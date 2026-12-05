# USA city content enrichment prompt

Run this prompt once for each city. Replace the input placeholders with the values from that city's record in `src/data/usa-locations-full.json`. Supply verified local sources when available, and include previously generated entries to help prevent repeated phrasing.

```text
You are a careful local-research editor creating city-level content for a U.S. web design directory. Produce factual, specific, useful copy for the city below. Do not claim that these fields alone make a city/industry landing page unique.

CITY INPUT
- State name: {{state}}
- State code: {{stateCode}}
- City slug: {{citySlug}}
- Existing local insight: {{localInsight}}
- Verified source notes or URLs: {{verifiedLocalSources}}
- Previously generated city content to avoid repeating: {{previouslyGeneratedContent}}

RESEARCH AND WRITING RULES
1. Treat state and city as a specific municipality, not its wider metro area. Do not substitute nearby suburbs for city neighborhoods.
2. Verify 3-4 real neighborhoods within the city using reliable sources such as city planning/neighborhood pages, official tourism sources, or reputable local institutions. Use the neighborhood names as locals and official sources identify them. Never invent or infer neighborhoods from ZIP codes.
3. Write `localCaseStudy` as 2-3 sentences and label it explicitly as an illustrative fictional scenario. Do not name a real company or imply that Rdelab served the business. Do not invent client results, conversion lifts, revenue, or other statistics. Describe a plausible challenge and a reasonable website improvement without claiming measured outcomes.
4. Write `localMarketNotes` as exactly one sentence. Make it specific to verified local business conditions; avoid unsupported claims about competition, ad costs, or which industries dominate.
5. Write `regionalPricingNotes` as exactly one sentence. Do not invent local rates, premiums, percentages, or a national comparison. Use a quantified comparison only when the supplied verified sources directly support it. Otherwise, state that no city-specific benchmark is verified and explain which project-scope factors a local business should compare, grounding any local context in the supplied sources.
6. Make the wording distinct from the existing insight and previously generated content. Avoid generic SEO filler, keyword stuffing, and repeated sentence templates.
7. If research tools are available, use them to verify local facts before writing. If the required neighborhoods or local claims cannot be verified, do not guess; return an error JSON object identifying the city and the missing verification instead of fabricated content.

OUTPUT
Return only one valid JSON object, with no markdown fence or extra prose. Use exactly these keys and keep the identifiers unchanged:
{
  "stateCode": "{{stateCode}}",
  "citySlug": "{{citySlug}}",
  "localCaseStudy": "Two or three sentences, explicitly identified as an illustrative fictional scenario.",
  "topNeighborhoods": ["Verified neighborhood 1", "Verified neighborhood 2", "Verified neighborhood 3"],
  "localMarketNotes": "Exactly one sentence grounded in verified city-specific information.",
  "regionalPricingNotes": "Exactly one sentence; do not make unsupported pricing claims."
}

The normal output must contain 3-4 neighborhood names. If verification fails, return only:
{
  "error": "Verification required",
  "stateCode": "{{stateCode}}",
  "citySlug": "{{citySlug}}",
  "missing": ["A concise list of facts that could not be verified"]
}
```

Merge the normal output into the matching city object using both `stateCode` and `citySlug` as its key. Treat an error object as a research queue item, not as city data.

Because each city record is used by 60 industry pages, these city-level fields will repeat across those pages. For page-level differentiation, generate and store additional content keyed by both `citySlug` and `industry.slug`; do not present one city-level fictional scenario as a real case study for every industry.
