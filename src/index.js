import { app, startServer, corsOptions } from "./utils/server.js";
import { getYtThumbnail } from "./utils/ytThumbnail.js";
import fs from "fs";
import cors from "cors";
import nconf from "nconf";
import playwright from "playwright";
nconf.argv().file({ file: "config.json" || "./config.json" });

const instagramPlaceholder = fs.readFileSync("./placeholders/instagram.png");
const instagramHTML = fs.readFileSync("./templates/instagram.html", "utf-8");
let firefoxBrowser = null;
let firefoxContext;

const initFirefox = async () => {
	if (firefoxBrowser === null) {
		firefoxBrowser = await playwright.firefox.launch({
			headless: false,
			logger: {
				isEnabled: name => name === "browser",
				log: (name, severity, message) => console.log(`${name} ${message}`),
			},
		});

		firefoxContext = await firefoxBrowser.newContext();

		firefoxContext.on("close", () => {
			firefoxBrowser = null;
			firefoxContext = null;
		});
	}
};

app.get("/youtube", cors(corsOptions), async (req, res) => {
	try {
		const { id, resolution } = req.query;
		if (!id) throw new Error("Video ID is required");
		const imageFile = await getYtThumbnail(id, resolution);
		if (!imageFile) throw new Error("Image could not be generated.");
		res.setHeader("Content-Type", "image/jpeg");
		res.setHeader("Content-Length", imageFile.length);
		res.send(imageFile);
	} catch (error) {
		console.error("Error fetching YouTube thumbnail:", error);
		return res.status(500).send("Something went wrong while fetching the YouTube thumbnail.");
	}
});

app.get("/instagram", cors(corsOptions), async (req, res) => {
	try {
		const { id, width, height, reel = "false" } = req.query;
		if (!id) {
			res.writeHead(200, {
				"Content-Type": "image/png",
				"Content-Length": instagramPlaceholder.length,
				"Cache-Control": "max-age=5184000, immutable, stale-if-error=86400, stale-while-revalidate=86400",
			});
			res.end(instagramPlaceholder);
			return;
		}
		const isReel = reel === "true";
		const url = isReel ? `https://www.instagram.com/reel/${id}/` : `https://www.instagram.com/p/${id}/`;
		let page;
		try {
			await initFirefox();

			const html = instagramHTML
				.replaceAll("##URL##", url)
				.replaceAll("##WIDTH##", width);
			console.log(`HTML: ${html}`);
			page = await firefoxContext.newPage();

			await page.setContent(html, { waitUntil: "networkidle", timeout: 50000 });

			const buffer = await page.locator("id=instagram-container").screenshot({ x: 0, y: 0, width, height });

			// await page.close();
			console.log("buffer", buffer);
			res.writeHead(200, {
				"Content-Type": "image/png",
				"Content-Length": buffer.length,
				"Cache-Control": "max-age=5184000, immutable, stale-if-error=86400, stale-while-revalidate=86400",
			});
			console.log(`Instagram image fetched successfully for ID: ${id}`);
			res.end(buffer);
		} catch (e) {
			console.log(e);
			if (typeof page?.close === "function") {
				await page.close();
			}
		}
	} catch (error) {
		console.error("Error fetching Instagram:", error);
		res.writeHead(200, {
			"Content-Type": "image/png",
			"Content-Length": instagramPlaceholder.length,
			"Cache-Control": "max-age=5184000, immutable, stale-if-error=86400, stale-while-revalidate=86400",
		});
		res.end(instagramPlaceholder);
	}
});

startServer();
