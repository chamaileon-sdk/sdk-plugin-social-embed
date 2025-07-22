import { app, startServer, corsOptions } from "./utils/server.js";
import fs from "fs";
import cors from "cors";
import playwright from "playwright";

let chromeBrowser = null;
let chromeContext;

let firefoxBrowser = null;
let firefoxContext;

const facebookHTML = fs.readFileSync("./templates/facebook.html", "utf-8");
const instagramHTML = fs.readFileSync("./templates/instagram.html", "utf-8");
const twitterHTML = fs.readFileSync("./templates/twitter.html", "utf-8");

const facebookPlaceholder = fs.readFileSync("./placeholders/facebook.png");
const instagramPlaceholder = fs.readFileSync("./placeholders/instagram.png");
const twitterPlaceholder = fs.readFileSync("./placeholders/twitter.png");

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

const initChromium = async () => {
	if (chromeBrowser === null) {
		chromeBrowser = await playwright.chromium.launch({
			headless: false,
			logger: {
				isEnabled: name => name === "browser",
				log: (name, severity, message) => console.log(`${name} ${message}`),
			},
		});

		chromeContext = await chromeBrowser.newContext();

		chromeContext.on("close", () => {
			chromeBrowser = null;
			chromeContext = null;
		});
	}
};

app.get("/twitter/", cors(corsOptions), async (req, res) => {
	const { url, theme } = req.query;
	if (!url) {
		res.writeHead(200, {
			"Content-Type": "image/png",
			"Content-Length": twitterPlaceholder.length,
			"Cache-Control": "max-age=5184000, immutable, stale-if-error=86400, stale-while-revalidate=86400",
		});
		res.end(twitterPlaceholder);
		return;
	}
	const width = 550;
	const height = 1000;
	try {
		const response = await fetch(`https://publish.twitter.com/oembed?url=${url}&maxwidth=${width}`);
		const { html: oEmbedHTML } = await response.json();

		if (!oEmbedHTML) {
			res.writeHead(200, {
				"Content-Type": "image/png",
				"Content-Length": twitterPlaceholder.length,
				"Cache-Control": "max-age=5184000, immutable, stale-if-error=86400, stale-while-revalidate=86400",
			});
			res.end(twitterPlaceholder);
			return;
		}
		let page;
		try {
			await initFirefox();

			const html = twitterHTML
				.replaceAll("##HTML##", oEmbedHTML)
				.replaceAll("##WIDTH##", width)
				.replaceAll("##theme##", theme || "light");

			page = await firefoxContext.newPage();

			await page.setContent(html, { waitUntil: "networkidle", timeout: 50000 });

			const buffer = await page.locator("id=twitter-container").screenshot({ x: 0, y: 0, width, height });

			await page.close();

			res.writeHead(200, {
				"Content-Type": "image/png",
				"Content-Length": buffer.length,
				"Cache-Control": "max-age=5184000, immutable, stale-if-error=86400, stale-while-revalidate=86400",
			});

			res.end(buffer);
		} catch (e) {
			console.error("Error in Twitter:", e);
			if (typeof page?.close === "function") {
				await page.close();
			}
			res.writeHead(200, {
				"Content-Type": "image/png",
				"Content-Length": twitterPlaceholder.length,
				"Cache-Control": "max-age=5184000, immutable, stale-if-error=86400, stale-while-revalidate=86400",
			});
			res.end(twitterPlaceholder);
		}
	} catch (error) {
		console.error("Error fetching Twitter:", error);
		res.writeHead(200, {
			"Content-Type": "image/png",
			"Content-Length": twitterPlaceholder.length,
			"Cache-Control": "max-age=5184000, immutable, stale-if-error=86400, stale-while-revalidate=86400",
		});
		res.end(twitterPlaceholder);
	}
});

app.get("/facebook/", cors(corsOptions), async (req, res) => {
	try {
		const { id } = req.query;
		if (!id) {
			res.writeHead(200, {
				"Content-Type": "image/png",
				"Content-Length": facebookPlaceholder.length,
				"Cache-Control": "max-age=5184000, immutable, stale-if-error=86400, stale-while-revalidate=86400",
			});
			res.end(facebookPlaceholder);
			return;
		}
		const url = `https://www.facebook.com/photo/?fbid=${id}`;

		const width = 500;
		const height = 600;
		let page;
		try {
			await initChromium();

			const html = facebookHTML
				.replaceAll("##URL##", url)
				.replaceAll("##WIDTH##", width);

			page = await chromeContext.newPage();

			await page.setContent(html, { waitUntil: "networkidle", timeout: 50000 });

			const buffer = await page.locator("id=facebook-container").screenshot({ x: 0, y: 0, width, height });

			await page.close();

			res.writeHead(200, {
				"Content-Type": "image/png",
				"Content-Length": buffer.length,
				"Cache-Control": "max-age=5184000, immutable, stale-if-error=86400, stale-while-revalidate=86400",
			});

			res.end(buffer);
		} catch (e) {
			console.error("Error in Facebook:", e);
			if (typeof page?.close === "function") {
				await page.close();
			}
			res.writeHead(200, {
				"Content-Type": "image/png",
				"Content-Length": facebookPlaceholder.length,
				"Cache-Control": "max-age=5184000, immutable, stale-if-error=86400, stale-while-revalidate=86400",
			});
			res.end(facebookPlaceholder);
		}
	} catch (error) {
		console.error("Error fetching Facebook:", error);
		res.writeHead(200, {
			"Content-Type": "image/png",
			"Content-Length": facebookPlaceholder.length,
			"Cache-Control": "max-age=5184000, immutable, stale-if-error=86400, stale-while-revalidate=86400",
		});
		res.end(facebookPlaceholder);
	}
});

app.get("/instagram", cors(corsOptions), async (req, res) => {
	try {
		const { id } = req.query;
		const width = 500;
		const height = 700;

		if (!id) {
			res.writeHead(200, {
				"Content-Type": "image/png",
				"Content-Length": instagramPlaceholder.length,
				"Cache-Control": "max-age=5184000, immutable, stale-if-error=86400, stale-while-revalidate=86400",
			});
			res.end(instagramPlaceholder);
			return;
		}
		const url = `https://www.instagram.com/p/${id}/`;
		let page;
		try {
			await initFirefox();

			const html = instagramHTML
				.replaceAll("##URL##", url)
				.replaceAll("##WIDTH##", width);

			page = await firefoxContext.newPage();

			await page.setContent(html, { waitUntil: "networkidle", timeout: 50000 });

			const buffer = await page.locator("id=instagram-container").screenshot({ x: 0, y: 0, width, height });

			await page.close();

			res.writeHead(200, {
				"Content-Type": "image/png",
				"Content-Length": buffer.length,
				"Cache-Control": "max-age=5184000, immutable, stale-if-error=86400, stale-while-revalidate=86400",
			});

			res.end(buffer);
		} catch (e) {
			console.error("Error in Instagram:", e);
			if (typeof page?.close === "function") {
				await page.close();
			}
			res.writeHead(200, {
				"Content-Type": "image/png",
				"Content-Length": instagramPlaceholder.length,
				"Cache-Control": "max-age=5184000, immutable, stale-if-error=86400, stale-while-revalidate=86400",
			});
			res.end(instagramPlaceholder);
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
