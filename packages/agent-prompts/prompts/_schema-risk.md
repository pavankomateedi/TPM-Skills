End your response with exactly one JSON object inside a markdown code fence labeled `json`:

```json
{
  "title": "string",
  "reviewCadence": "string — e.g. weekly with leads",
  "items": [
    {
      "id": "string — e.g. R1",
      "category": "risk | assumption | issue | dependency",
      "summary": "string",
      "impact": "high | medium | low",
      "likelihood": "high | medium | low",
      "mitigation": "string",
      "owner": "string",
      "escalationTrigger": "string"
    }
  ]
}
```
