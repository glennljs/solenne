import { renderToString } from "react-dom/server";
import App from "./App";
import {
	absoluteUrl,
	getStructuredData,
	getSeoMetadata,
	marketingRoutePaths,
	SITE_NAME,
	SITE_URL,
} from "./seo";

export {
	absoluteUrl,
	getStructuredData,
	getSeoMetadata,
	marketingRoutePaths,
	SITE_NAME,
	SITE_URL,
};

export function render(pathname: string) {
	return renderToString(<App pathname={pathname} />);
}
