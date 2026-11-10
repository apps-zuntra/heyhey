# HeyHeyy product demo images

Real screenshots of the real app (card templates, Contacts, Events, Insights), composed on colour panels.
The names, companies and numbers are illustrative sample data; the people and photos are the sample profiles already in the repo (Arjun Mehta, Elena Rostova, ...).

| File | Size | Use |
|---|---|---|
| heyheyy-hero.png | 2400x1500 | Page hero: Contacts dashboard plus two real cards |
| heyheyy-tile-cards.png | 1500x1500 | Feature tile: digital cards |
| heyheyy-tile-events.png | 1500x1500 | Feature tile: events and check-in |
| heyheyy-tile-insights.png | 1500x1500 | Feature tile: card analytics |

## Remake them
1. `npx vite --port 5181` (development only).
2. The sample screens are rendered by `src/dev/DemoCapture.tsx`:
   `/__demo-capture?t=scan_share&theme=ivory&brand=%23355c48` (a card),
   `/__demo-capture?view=leads|events|analytics` (a dashboard).
3. Screenshot them into `assets/`, then open `compose.html` and export each `.art` block.
