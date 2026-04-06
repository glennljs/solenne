import { FinalCTA } from "./components/FinalCTA";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { HowItWorks } from "./components/HowItWorks";
import { MobileBar } from "./components/MobileBar";
import { PrivacyPolicyPage } from "./components/PrivacyPolicyPage";
import { SocialProof } from "./components/SocialProof";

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
			<Hero waitlistEnabled={waitlistEnabled} />
			<HowItWorks />
			<SocialProof />
			<FinalCTA waitlistEnabled={waitlistEnabled} />
			<Footer />
			<MobileBar />
		</>
	);
}
