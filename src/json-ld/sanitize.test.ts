import { describe, expect, it } from "vitest"

import { sanitizeJsonLd } from "./sanitize"

describe("sanitizeJsonLd", () => {
	it.each([
		{
			expected:
				'{"name":"\\u003c/script>\\u003cscript>alert(1)\\u003c/script>"}',
			schema: { name: "</script><script>alert(1)</script>" },
			situation: "a value closes the script tag",
		},
		{
			expected: '{"text":"\\u003c!-- hidden"}',
			schema: { text: "<!-- hidden" },
			situation: "a value opens an HTML comment",
		},
		{
			expected: '{"@type":"Thing","name":"Laon & Reims > Paris"}',
			schema: { "@type": "Thing", name: "Laon & Reims > Paris" },
			situation: "no value contains a less-than sign",
		},
	])(
		"should escape every less-than sign when $situation",
		({ expected, schema }) => {
			expect(sanitizeJsonLd(schema)).toBe(expected)
		},
	)

	it("should keep the data when the escaped JSON is parsed back", () => {
		expect(
			JSON.parse(sanitizeJsonLd({ name: "</script><b>Hexa</b>" })),
		).toEqual({ name: "</script><b>Hexa</b>" })
	})
})
