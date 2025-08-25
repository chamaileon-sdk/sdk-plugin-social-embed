import express from "express";
import nconf from "nconf";
import cors from "cors";
import fs from "fs";
import path from "path";
import { createTerminus } from "@godaddy/terminus";
import { Readable } from "stream";
import { thumbnail, twitter, facebook, instagram } from "./core.js";
const socialHtml = fs.readFileSync("./assets/socialMediaEmbed.html", "utf-8");

nconf.argv().file({ file: "config.json" || "./config.json" });
const app = express();
const configFile = nconf.get();

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({
	extended: true,
	limit: "100kb",
}));

app.disable("x-powered-by");

app.use(cors({
	origin: true,
	credentials: true,
	methods: [ "GET" ],
}));

app.use("/assets", express.static(path.join(process.cwd(), "assets")));

if (!configFile.port) {
	console.error("ExpressServer: Can't start a server without a defined port");
	process.exit(1);
}

app.get("/", (req, res) => {
	res.setHeader("Content-Type", "text/html");
	res.status(200).send(socialHtml);
});

app.get("/thumbnail", async (req, res) => {
	try {
		const buffer = await thumbnail();
		res.set({
			"Content-Type": "image/png",
			"Content-Length": buffer.length,
			"Cache-Control": "max-age=5184000, immutable, stale-if-error=86400, stale-while-revalidate=86400",
		});
		Readable.from(buffer).pipe(res);
	} catch (error) {
		console.error("Error in /thumbnail:", error);
		res.status(500).send("something went wrong");
	}
});

app.get("/social-media-embed/:platform/:id", async (req, res) => {
	const { theme } = req.query;
	const { platform, id } = req.params;

	try {
		if (!platform || !id) {
			return res.status(400).send("Invalid URL");
		}

		let buffer;
		switch (platform) {
			case "facebook":
				buffer = await facebook(id);
				break;
			case "twitter":
				buffer = await twitter(id, theme);
				break;
			case "instagram":
				buffer = await instagram(id);
				break;
			case "x":
				buffer = await twitter(id, theme);
				break;
			default:
				return res.status(400).send("Unsupported social media platform");
		}

		if (!buffer || !Buffer.isBuffer(buffer)) {
			return res.status(500).json({ error: "Failed to generate image" });
		}

		res.set({
			"Content-Type": "image/png",
			"Content-Length": buffer.length,
			"Cache-Control": "max-age=5184000, immutable, stale-if-error=86400, stale-while-revalidate=86400",
		});

		Readable.from(buffer).pipe(res);
	} catch (error) {
		console.error("Error in /social-media-embed:", error);
		res.status(500).send("something went wrong");
	}
});

const server = app.listen(configFile.port, (err) => {
	if (err) {
		console.error("ExpressServer: Error while starting server:", err);
		process.exit(1);
	}

	console.info(`ExpressServer: Server is listening on port ${configFile.port}`);
});

createTerminus(server, {
	timeout: 70000,
});
