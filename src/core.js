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
	const width = 550;
	const height = 1000;
	const response = await fetch(`https://publish.twitter.com/oembed?url=https://x.com/i/status/${tweetId}&theme=${theme || "light"}`);

	const { html: oEmbedHTML } = await response.json();

	if (!oEmbedHTML) return twitterPlaceholder;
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
		return buffer;
	} catch (e) {
		console.error("Error in Twitter:", e);
		if (typeof page?.close === "function") {
			await page.close();
		}
	}
};

export const facebook = async (postId) => {
	const fbUrl = `https://www.facebook.com/photo/?fbid=${postId}`;
	const width = 500;
	const height = 600;
	let page;
	try {
		await initChromium();

		const html = facebookHTML
			.replaceAll("##URL##", fbUrl)
			.replaceAll("##WIDTH##", width);

		page = await chromeContext.newPage();

		await page.setContent(html, { waitUntil: "networkidle", timeout: 50000 });

		const buffer = await page.locator("id=facebook-container").screenshot({ x: 0, y: 0, width, height });

		await page.close();
		return buffer;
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

	const width = 500;
	const height = 700;

	try {
		await initFirefox();

		const html = instagramHTML
			.replaceAll("##URL##", instaUrl)
			.replaceAll("##WIDTH##", width);

		page = await firefoxContext.newPage();

		await page.setContent(html, { waitUntil: "networkidle", timeout: 50000 });

		const buffer = await page.locator("id=instagram-container").screenshot({ x: 0, y: 0, width, height });

		await page.close();
		return buffer;
	} catch (e) {
		console.error("Error in Instagram:", e);
		if (typeof page?.close === "function") {
			await page.close();
		}
		return instagramPlaceholder;
	}
};
