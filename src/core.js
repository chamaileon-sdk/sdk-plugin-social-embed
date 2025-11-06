import fs from "fs";
import playwright from "playwright";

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

const defaultWidth = 500;

const initFirefox = async () => {
	if (firefoxBrowser === null) {
		firefoxBrowser = await playwright.firefox.launch({
			headless: true,
			logger: {
				isEnabled: name => name === "browser",
				log: (name, severity, message) => console.log(`${name} ${message}`),
			},
		});

		firefoxContext = await firefoxBrowser.newContext({ viewport: { width: 600, height: 1000 } });

		firefoxContext.on("close", () => {
			firefoxBrowser = null;
			firefoxContext = null;
		});
	}
};

const initChromium = async () => {
	if (chromeBrowser === null) {
		chromeBrowser = await playwright.chromium.launch({
			headless: true,
			logger: {
				isEnabled: name => name === "browser",
				log: (name, severity, message) => console.log(`${name} ${message}`),
			},
		});

		chromeContext = await chromeBrowser.newContext({ viewport: { width: 700, height: 1000 } });

		chromeContext.on("close", () => {
			chromeBrowser = null;
			chromeContext = null;
		});
	}
};

export const thumbnail = async () => {
	console.log("Generating thumbnail...");
	const viewportWidth = 700;
	const width = 270;
	const height = 310;
	const ratio = Math.round(1000 * width / viewportWidth) / 1000;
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

		return buffer;
	} catch (e) {
		if (typeof page?.close === "function") {
			await page.close();
		}
		throw e;
	}
};

export const twitter = async (tweetId, theme) => {
	const response = await fetch(`https://publish.twitter.com/oembed?url=https://x.com/i/status/${tweetId}&theme=${theme || "light"}`);

	const { html: oEmbedHTML } = await response.json();

	if (!oEmbedHTML) return twitterPlaceholder;
	let page;
	try {
		await initFirefox();
		const html = twitterHTML
			.replaceAll("##HTML##", oEmbedHTML)
			.replaceAll("##WIDTH##", defaultWidth)
			.replaceAll("##theme##", theme || "light");

		page = await firefoxContext.newPage();

		await page.setContent(html, { waitUntil: "networkidle", timeout: 50000 });
		const box = await page.locator("#twitter-container").boundingBox();
		const buffer = await page.screenshot({ clip: { x: box.x, y: box.y, width: box.width, height: box.height } });

		await page.close();
		return { buffer, ratio: box.width / box.height };
	} catch (e) {
		console.error("Error in Twitter:", e);
		if (typeof page?.close === "function") {
			await page.close();
		}
	}
};

export const facebook = async (postId, fbPage = "") => {
	const fbUrl = () => {
		if (fbPage === "reel") return `https://www.facebook.com/reel/${postId}`;
		if (fbPage !== "none" && fbPage) return `https://www.facebook.com/${fbPage}/posts/${postId}`;
		return `https://www.facebook.com/facebook/posts/${postId}`;
	};
	let page;
	try {
		await initChromium();

		const html = facebookHTML
			.replaceAll("##URL##", fbUrl())
			.replaceAll("##WIDTH##", defaultWidth);

		page = await chromeContext.newPage();
		await page.setContent(html, { waitUntil: "networkidle", timeout: 50000 });
		const box = await page.locator("#facebook-container").boundingBox();
		const buffer = await page.screenshot({ clip: { x: box.x, y: box.y, width: box.width, height: box.height } });

		await page.close();
		return { buffer, ratio: box.width / box.height };
	} catch (e) {
		console.error("Error in Facebook:", e);
		if (typeof page?.close === "function") {
			await page.close();
		}
		return facebookPlaceholder;
	}
};

export const instagram = async (postId) => {
	const instaUrl = `https://www.instagram.com/p/${postId}/`;
	let page;
	try {
		await initFirefox();

		const html = instagramHTML
			.replaceAll("##URL##", instaUrl)
			.replaceAll("##WIDTH##", defaultWidth);

		page = await firefoxContext.newPage();

		await page.setContent(html, { waitUntil: "networkidle", timeout: 50000 });
		const box = await page.locator("#instagram-container").boundingBox();
		const buffer = await page.screenshot({ clip: { x: box.x, y: box.y, width: box.width, height: box.height } });

		await page.close();
		return { buffer, ratio: box.width / box.height };
	} catch (e) {
		console.error("Error in Instagram:", e);
		if (typeof page?.close === "function") {
			await page.close();
		}
		return instagramPlaceholder;
	}
};
