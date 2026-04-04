import { FinalCTA } from "./components/FinalCTA";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { MobileBar } from "./components/MobileBar";
import { PrivacyPolicyPage } from "./components/PrivacyPolicyPage";

type AppProps = {
	waitlistEnabled: boolean;
};

export default function App({ waitlistEnabled }: AppProps) {
	const normalizedPath = decodeURIComponent(window.location.pathname)
		.trim()
		.replace(/\/+$/, "");

	if (normalizedPath === "/privacy") {
		return <PrivacyPolicyPage />;
	}

	return (
		<>
			<Header />
			<Hero />
			<FinalCTA waitlistEnabled={waitlistEnabled} />
			<Footer />
			<MobileBar />
		</>
	);
}
