import express from "express";
import fs from "fs";
import playwright from "playwright";

// eslint-disable-next-line new-cap
const router = express.Router();

let chromeBrowser = null;
let chromeContext;

let firefoxBrowser = null;
let firefoxContext;

const facebookHTML = fs.readFileSync("./templates/facebook.html", "utf-8");
const instagramHTML = fs.readFileSync("./templates/instagram.html", "utf-8");
const twitterHTML = fs.readFileSync("./templates/twitter.html", "utf-8");
const thumbnailHTML = fs.readFileSync("./templates/thumbnail.html", "utf-8");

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

export default function () {
	router.get("/thumbnail", async (req, res) => {
		console.log("Generating thumbnail...");
		const viewportWidth = 700;
		const width = 270;
		const height = 310;
		const ratio = Math.round(1000 * width / viewportWidth) / 1000;
		try {
			let page;
			try {
				await initChromium();

				const json = fs.readFileSync("./test.json", "utf-8");

				const html = thumbnailHTML
					.replace("##RATIO##", ratio)
					.replace("##WIDTH##", width)
					.replace("##HEIGHT##", height)
					.replace("##VIEWPORTW##", viewportWidth);

				page = await chromeContext.newPage();
				const watchDog = page.waitForFunction(() => {
				// eslint-disable-next-line no-undef
					return window.isThumbnailLoaded === true;
				});

				await page.addInitScript((documentJson) => {
				// eslint-disable-next-line no-undef
					window.documentJson = documentJson;
				}, json);

				await page.addInitScript({ path: "../node_modules/@edmdesigner/json-preview-core/dist/jsonPreviewCore.js" });

				await page.goto("about:blank"); // this is needed to trigger the init scripts
				await page.setContent(html, { waitUntil: "domcontentloaded", timeout: 50000 });

				await watchDog;

				const buffer = await page.locator("id=thumbnail-container").screenshot({ x: 0, y: 0, width, height });

				await page.close();

				res.writeHead(200, {
					"Content-Type": "image/png",
					"Content-Length": buffer.length,
					"Cache-Control": "max-age=5184000, immutable, stale-if-error=86400, stale-while-revalidate=86400",
				});

				res.end(buffer);
			} catch (e) {
				if (typeof page?.close === "function") {
					await page.close();
				}
				throw e;
			}
		} catch (err) {
			console.error("Error generating thumbnail:", err);
			res.writeHead(500, {
				"Content-Type": "text/plain",
			});
			res.end("Error generating thumbnail");
		}
	});

	router.get("/twitter/", async (req, res) => {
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
			const response = await fetch(`https://publish.twitter.com/oembed?url=${url}`);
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

	router.get("/facebook/", async (req, res) => {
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

				page = await chromeContext.newPage();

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

	router.get("/instagram", async (req, res) => {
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

	return router;
}
