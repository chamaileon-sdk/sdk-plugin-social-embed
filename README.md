# sdk-plugin-social-embed

Social Embed APIs for fetching and rendering social media post previews as PNG images. Currently supports Facebook, X (Twitter), and Instagram platforms. 

## Social Media Embed APIs

The Social Media Embed APIs provide an endpoint to fetch and render social media post previews as PNG images. The endpoint currently supports Facebook, X (Twitter), and Instagram platforms.

### API Endpoint

Social Media Embed API endpoint:
- `${externalElementsBackendBaseUrl}/social-media-embed/:platform/:postId/:imageWidth/:theme/:brandPage.png`

For the endpoint, the parameters are as follows:
- `platform`: The social media platform of the post (e.g., 'facebook', 'x', 'instagram').
- `postId`: The unique identifier of the social media post to fetch.
- `imageWidth`: The desired width of the rendered image in pixels.
- `theme`: The theme of the rendered image, either 'light' or 'dark'. (only available for X (Twitter) platform)
- `brandPage`: (Optional) The brand page is optional and can be used for facebook posts where the page ID is needed. This parameter can be used for facebook videos or reels. But facebook videos and reels currently are highly unreliable due to facebook restrictions. Use at your own risk.

### Example API

Request URLs for social media embed API:
```js
// Facebook:
GET ${externalElementsBackendBaseUrl}/social-media-embed/facebook/1234567890123456/600/light.png

// X (Twitter):
GET ${externalElementsBackendBaseUrl}/social-media-embed/x/1651234567890123456/600/dark.png

// Instagram:
GET ${externalElementsBackendBaseUrl}/social-media-embed/instagram/CG1234567890/600/light.png
```

Response from social media embed API:
```js
sharp(buffer).resize({ width: Number(imageWidth), height: Math.round(Number(imageWidth) / ratio), fit: "inside" }).pipe(res);
```

### Working Example
For working example of Social Media Embed APIs, you can check out the [**social media embed repository**](https://github.com/chamaileon-sdk/sdk-plugin-social-embed).

In the packages of the repository, you will find most recent docker image that can be used to test the APIs locally.

```bash
docker pull ghcr.io/chamaileon-sdk/sdk-plugin-social-embed:latest
```
```bash
docker run -d -p 12003:12003 ghcr.io/chamaileon-sdk/sdk-plugin-social-embed:latest
```
Then you can access the API on: [http://localhost:12003/example](http://localhost:12003/example)

### Example Usage
A similar API is used for [**SDK Playground**](https://sdk-playground.chamaileon.io/) to render social media posts as png in the email editor. In the playground, a user is asked to provide social media post URL and then after certain regex operations and checks, the postId and platform are extracted to create the API endpoint.

Example usage on SDK Playground:
```js
const xPostUrl = "https://x.com/chamaileon_sdk/status/1539617531350192131";

const platform = "x";

const xPostId = xPostUrl.match(/^(?:https?:\/\/)?(?:www\.)?twitter\.com\/([A-Za-z0-9_]+)\/status\/(\d+)(?:[/?].*)?$/i)[1];

const sourceUrlToBeUsedOnApi = `${externalElementsBackendBaseUrl}/social-media-embed/x/${xPostId}/300/dark.png`;

// Direct API call example (sourceUrlToBeUsedOnApi):
GET `${externalElementsBackendBaseUrl}/social-media-embed/x/1539617531350192131/328/dark.png`
```

More info about API usage can be found [**here.**](https://chamaileon.io/sdk/v2/docs/email-editor/#social-media-embed-apis)

Screenshot of an example Social Media Embed API usage on SDK Playground:

<img src="./assets/image.png" width="300" />
