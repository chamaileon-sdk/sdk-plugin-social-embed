import express from "express";
import nconf from "nconf";
import cors from "cors";
import fs from "fs";
import { createTerminus } from "@godaddy/terminus";
import { thumbnail, twitter, facebook, instagram } from "./core.js";
import sharp from "sharp";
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

if (!configFile.port) {
	console.error("ExpressServer: Can't start a server without a defined port");
	process.exit(1);
}
app.get("/example", (req, res) => {
	res.setHeader("Content-Type", "text/html");
	res.status(200).send(socialHtml);
});

app.get("/thumbnail.png", async (req, res) => {
	try {
		const buffer = await thumbnail();
		res.set({
			"Content-Type": "image/png",
			"Content-Length": buffer.length,
			"Cache-Control": "max-age=5184000, immutable, stale-if-error=86400, stale-while-revalidate=86400",
		});
		sharp(buffer).pipe(res);
	} catch (error) {
		console.error("Error in /thumbnail:", error);
		res.status(500).send("something went wrong");
	}
});
app.get("/social-media-embed/:platform/:postId/:imageWidth/:theme/:brandPage.png", async (req, res) => {
	const { platform, postId, imageWidth, theme, brandPage } = req.params;
	try {
		if (!platform || !postId) {
			return res.status(400).send("Invalid URL");
		}

		let buffer;
		let ratio;
		switch (platform) {
			case "facebook":
				({ buffer, ratio } = await facebook(postId, brandPage));
				break;
			case "twitter":
				({ buffer, ratio } = await twitter(postId, theme));
				break;
			case "instagram":
				({ buffer, ratio } = await instagram(postId));
				break;
			case "x":
				({ buffer, ratio } = await twitter(postId, theme));
				break;
			default:
				return res.status(400).send("Unsupported social media platform");
		}

		if (!buffer || !Buffer.isBuffer(buffer)) {
			return res.status(500).json({ error: "Failed to generate image" });
		}
		res.set({
			"Content-Type": "image/png",
			"Cache-Control": "no-cache, no-store, must-revalidate",
			Expires: "0",
		});
		sharp(buffer).resize({ width: Number(imageWidth), height: Math.round(Number(imageWidth) / ratio), fit: "inside" }).pipe(res);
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
