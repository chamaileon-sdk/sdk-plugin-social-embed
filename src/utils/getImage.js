import nconf from "nconf";
nconf.argv().file({ file: "config.json" || "./config.json" });
const baseUrls = nconf.get("socialFetchBaseUrls");

const resolutionOptions = (resolution, medium) => {
	if (medium === "yt") {
		// 120x90
		if (resolution === "small") return "default";
		// 320x180
		if (resolution === "medium") return "mqdefault";
		// 480x360
		if (resolution === "high") return "hqdefault";
		// 640x480
		if (resolution === "standard") return "sddefault";
		// 1920x1080
		if (resolution === "max") return "maxresdefault";
		return "default";
	}
	if (medium === "ig") {
		// 150x150
		if (resolution === "small") return "t";
		// 320x320
		if (resolution === "medium") return "m";
		// 1080x1080
		if (resolution === "high") return "l";
		return "m";
	}
};

async function getYtThumbnail(videoId, resolution) {
	const response = await fetch(`${baseUrls.youtube}/${videoId}/${resolutionOptions(resolution, "yt")}.jpg`);
	if (!response.ok) throw new Error(`Failed to fetch thumbnail from videoId: ${videoId}`);
	const arrayBuffer = await response.arrayBuffer();
	const image = Buffer.from(arrayBuffer);
	return image;
}

async function getIgThumbnail(postId, resolution) {
	const response = await fetch(`${baseUrls.instagram}/${postId}/media/?size=${resolutionOptions(resolution, "ig")}`);
	if (!response.ok) throw new Error(`Failed to fetch IG thumbnail from postId: ${postId}`);
	const arrayBuffer = await response.arrayBuffer();
	const image = Buffer.from(arrayBuffer);
	return image;
}

export {
	getYtThumbnail,
	getIgThumbnail,
};
