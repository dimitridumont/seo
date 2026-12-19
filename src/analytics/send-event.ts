export const sendGAEvent = (
	event: string,
	params?: Record<string, unknown>,
) => {
	if (typeof window === "undefined") return

	window.dataLayer = window.dataLayer || []

	if (typeof window.gtag !== "function") {
		window.gtag = function gtag() {
			// eslint-disable-next-line prefer-rest-params -- gtag.js ne lit dans dataLayer que des objets Arguments
			window.dataLayer?.push(arguments)
		}
	}

	window.gtag("event", event, params)
}

declare global {
	interface Window {
		gtag?: (
			command: string,
			action: string,
			params?: Record<string, unknown>,
		) => void
		dataLayer?: unknown[]
	}
}
