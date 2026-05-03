End your response with exactly one JSON object inside a markdown code fence labeled `json`:

```json
{
  "title": "string",
  "criticalPath": ["string — dependency names in order", "..."],
  "dependencies": [
    {
      "id": "string — short id e.g. D1",
      "name": "string",
      "type": "team | system | vendor | api | other",
      "owner": "string",
      "neededBy": "string — milestone or date",
      "status": "not_started | in_progress | done | blocked",
      "notes": "string"
    }
  ]
}
```
