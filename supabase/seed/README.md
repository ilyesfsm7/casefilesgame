# Trusted card seed

Private cards must be prepared outside the browser bundle and loaded only by a trusted operator.

1. Create a JSON array matching the `PrivateCardSeed` contract:

```json
[
  {
    "caseId": "kestrel",
    "characterId": "dr-simone-achebe",
    "name": { "en": "Dr. Simone Achebe", "ar": "د. سيمون أتشيبي" },
    "publicRole": { "en": "Onboard Physician", "ar": "طبيبة القطار" },
    "publicRelation": { "en": "Old family friend", "ar": "صديقة قديمة للعائلة" },
    "secretTruth": { "en": "PRIVATE CARD TEXT", "ar": "نص البطاقة الخاص" },
    "isKiller": true,
    "oath": { "en": "The Oath...", "ar": "القسم..." }
  }
]
```

2. Generate a SQL migration outside the client bundle:

```text
node tools/generate-card-seed.mjs supabase/seed/kestrel-cards.json supabase/seed/kestrel-cards.sql
```

3. Review the generated SQL and apply it through a trusted Supabase migration workflow.

Never place this JSON or generated SQL under `case-files-pwa/`, because those files are part of the public client deployment.
