import { describe, expect, it } from "vitest"

import {
	buildBreadcrumbSchema,
	buildLocalBusinessSchema,
	buildOrganizationSchema,
	buildServiceSchema,
} from "./builders"

const ADDRESS = {
	city: "Laon",
	country: "FR",
	postalCode: "02000",
	region: "Hauts-de-France",
	street: "1 rue Sérurier",
}

const BUSINESS = {
	address: ADDRESS,
	description: "Nettoyage extérieur",
	email: "contact@exemple.fr",
	geo: { latitude: 49.56, longitude: 3.62 },
	name: "Exemple",
	openingHours: { closes: "18:00", days: ["Monday"], opens: "08:00" },
	telephone: "+33300000000",
	url: "https://exemple.fr",
}

const POSTAL_ADDRESS = {
	"@type": "PostalAddress",
	addressCountry: "FR",
	addressLocality: "Laon",
	addressRegion: "Hauts-de-France",
	postalCode: "02000",
	streetAddress: "1 rue Sérurier",
}

describe("buildLocalBusinessSchema", () => {
	it("should emit only the required fields when no option is given", () => {
		expect(buildLocalBusinessSchema(BUSINESS)).toStrictEqual({
			"@context": "https://schema.org",
			"@id": "https://exemple.fr/#localbusiness",
			"@type": "LocalBusiness",
			address: POSTAL_ADDRESS,
			description: "Nettoyage extérieur",
			email: "contact@exemple.fr",
			geo: {
				"@type": "GeoCoordinates",
				latitude: 49.56,
				longitude: 3.62,
			},
			name: "Exemple",
			openingHoursSpecification: [
				{
					"@type": "OpeningHoursSpecification",
					closes: "18:00",
					dayOfWeek: ["Monday"],
					opens: "08:00",
				},
			],
			telephone: "+33300000000",
			url: "https://exemple.fr",
		})
	})

	it.each([
		{ countKey: "reviewCount", countType: undefined },
		{ countKey: "reviewCount", countType: "review" as const },
		{ countKey: "ratingCount", countType: "rating" as const },
	])(
		"should count with $countKey when the count type is $countType",
		({ countKey, countType }) => {
			expect(
				buildLocalBusinessSchema({
					...BUSINESS,
					aggregateRating: { count: 12, countType, value: 4.8 },
				}).aggregateRating,
			).toStrictEqual({
				"@type": "AggregateRating",
				bestRating: 5,
				[countKey]: 12,
				ratingValue: 4.8,
				worstRating: 1,
			})
		},
	)

	it("should flatten the review text and rate it 5 when no rating is given", () => {
		expect(
			buildLocalBusinessSchema({
				...BUSINESS,
				reviews: [{ name: "Ada", text: "Très bien\nmerci " }],
			}).review,
		).toStrictEqual([
			{
				"@type": "Review",
				author: { "@type": "Person", name: "Ada" },
				reviewBody: "Très bien merci",
				reviewRating: {
					"@type": "Rating",
					bestRating: 5,
					ratingValue: 5,
					worstRating: 1,
				},
			},
		])
	})

	it("should build the catalog from the services when no catalog is given", () => {
		expect(
			buildLocalBusinessSchema({
				...BUSINESS,
				services: [
					{ description: "Toitures", name: "Démoussage" },
					{
						description: "Façades",
						name: "Ravalement",
						url: "/ravalement",
					},
				],
				servicesCatalogName: "Nos services",
			}).hasOfferCatalog,
		).toStrictEqual({
			"@type": "OfferCatalog",
			itemListElement: [
				{
					"@type": "Offer",
					itemOffered: {
						"@type": "Service",
						description: "Toitures",
						name: "Démoussage",
					},
				},
				{
					"@type": "Offer",
					itemOffered: {
						"@type": "Service",
						description: "Façades",
						name: "Ravalement",
						url: "/ravalement",
					},
				},
			],
			name: "Nos services",
		})
	})

	it("should keep the given catalog when services are also given", () => {
		expect(
			buildLocalBusinessSchema({
				...BUSINESS,
				hasOfferCatalog: { "@type": "OfferCatalog", name: "Tarifs" },
				services: [{ description: "Toitures", name: "Démoussage" }],
			}).hasOfferCatalog,
		).toStrictEqual({ "@type": "OfferCatalog", name: "Tarifs" })
	})

	it("should add sameAs to an area only when it is given", () => {
		expect(
			buildLocalBusinessSchema({
				...BUSINESS,
				areaServed: [
					{
						name: "Aisne",
						sameAs: "https://fr.wikipedia.org/wiki/Aisne",
						type: "AdministrativeArea",
					},
					{ name: "Laon", type: "City" },
				],
			}).areaServed,
		).toStrictEqual([
			{
				"@type": "AdministrativeArea",
				name: "Aisne",
				sameAs: "https://fr.wikipedia.org/wiki/Aisne",
			},
			{ "@type": "City", name: "Laon" },
		])
	})
})

describe("buildOrganizationSchema", () => {
	it("should emit only the required fields when no option is given", () => {
		expect(
			buildOrganizationSchema({
				address: ADDRESS,
				description: "Agence",
				email: "contact@exemple.fr",
				name: "Exemple",
				telephone: "+33300000000",
				url: "https://exemple.fr",
			}),
		).toStrictEqual({
			"@context": "https://schema.org",
			"@id": "https://exemple.fr/#organization",
			"@type": "Organization",
			address: POSTAL_ADDRESS,
			description: "Agence",
			email: "contact@exemple.fr",
			name: "Exemple",
			telephone: "+33300000000",
			url: "https://exemple.fr",
		})
	})
})

describe("buildServiceSchema", () => {
	it("should name the provider and prefix the id when both are given", () => {
		expect(
			buildServiceSchema({
				baseUrl: "https://exemple.fr",
				description: "Toitures",
				id: "/demoussage#service",
				name: "Démoussage",
				offers: { "@type": "Offer" },
				providerName: "Exemple",
				serviceType: "Nettoyage",
			}),
		).toStrictEqual({
			"@context": "https://schema.org",
			"@id": "https://exemple.fr/demoussage#service",
			"@type": "Service",
			description: "Toitures",
			name: "Démoussage",
			offers: { "@type": "Offer" },
			provider: {
				"@id": "https://exemple.fr/#localbusiness",
				"@type": "ProfessionalService",
				name: "Exemple",
			},
			serviceType: "Nettoyage",
		})
	})
})

describe("buildBreadcrumbSchema", () => {
	it("should number the items and use the base URL when an item has no path", () => {
		expect(
			buildBreadcrumbSchema("https://exemple.fr", [
				{ name: "Accueil" },
				{ name: "Services", path: "/services" },
			]),
		).toStrictEqual({
			"@context": "https://schema.org",
			"@type": "BreadcrumbList",
			itemListElement: [
				{
					"@type": "ListItem",
					item: "https://exemple.fr",
					name: "Accueil",
					position: 1,
				},
				{
					"@type": "ListItem",
					item: "https://exemple.fr/services",
					name: "Services",
					position: 2,
				},
			],
		})
	})
})
