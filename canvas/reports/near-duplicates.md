# Near-duplicate pieces

Pairs of pieces whose light thumbnails look almost the same: a cosine similarity of 0.92 or more between their
CLIP embeddings. Each is a candidate to merge, or to make look more distinct. Some are expected, such as a component
and the block built around it.

Written by `npm run similarity`; don't edit by hand.

| Piece                       | Looks like                     | Similarity |
| --------------------------- | ------------------------------ | ---------- |
| Code Block (Components)     | Response Examples (Components) | 0.953      |
| Case Review (Blocks)        | File Details (Blocks)          | 0.946      |
| Artifact Panel (Components) | Response Examples (Components) | 0.922      |
