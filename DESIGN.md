# Design and architecture

I considered a vector oscilloscope, a monochrome terminal and a pixel landscape at sundown. The scope emphasized trends over the game. The terminal made every decision look like a log line. The landscape puts a luminous snake in a quiet world and keeps the numbers legible beside it. A shared lime highlight follows the chosen action. A red apple is the immediate objective.

The board is the main control surface. At a narrow width, it comes before the breakdown. Navigation uses text, visible focus and selected states. Motion must respect pause and reduced motion. No remote artwork, tracking or runtime inference service.

```mermaid
flowchart LR
  E[Python grid] --> S[Relative state]
  S --> Q[NumPy Q table]
  Q --> A[Turn]
  A --> E
  E --> R[Reward and next state]
  R --> Q
  Q --> V[Validation games]
  V --> B[Selected table]
  B --> H[Held-out evaluation]
  B --> P[Pygame]
  B --> J[Browser data]
  H --> J
  J --> C[Canvas arena and inspector]
  C --> W[Browser simulation]
  W --> C
```

Training writes the artifacts. Evaluation and renderers cannot change the saved model. Browser parity tests replay the model against the Python environment.
