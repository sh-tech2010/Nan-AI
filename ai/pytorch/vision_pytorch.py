"""
Nan AI - PyTorch Vision CNN (Shape, Digit & Letter Classifier)
Operates on 16x16 or 28x28 grayscale patches with online incremental learning.
"""

from typing import Dict, List, Tuple
import torch
import torch.nn as nn
import torch.nn.functional as F


class VisionCNN(nn.Module):
    def __init__(self, max_classes: int = 128):
        super().__init__()
        self.conv1 = nn.Conv2d(1, 16, kernel_size=3, padding=1)
        self.bn1 = nn.BatchNorm2d(16)
        self.conv2 = nn.Conv2d(16, 32, kernel_size=3, padding=1)
        self.bn2 = nn.BatchNorm2d(32)
        self.pool = nn.AdaptiveAvgPool2d((4, 4))
        self.fc1 = nn.Linear(32 * 4 * 4, 64)
        self.fc2 = nn.Linear(64, max_classes)

        self.labels: List[str] = []
        self.samples: List[Tuple[torch.Tensor, int]] = []
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.to(self.device)

    def _to_tensor(self, pixels: List[float], size: int = 16) -> torch.Tensor:
        t = torch.tensor(pixels, dtype=torch.float32, device=self.device).view(1, 1, size, size)
        return t

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = F.relu(self.bn1(self.conv1(x)))
        x = F.max_pool2d(x, 2)
        x = F.relu(self.bn2(self.conv2(x)))
        x = self.pool(x)
        x = x.flatten(1)
        x = F.relu(self.fc1(x))
        return self.fc2(x)

    def teach(self, label: str, pixels: List[float], size: int = 16, steps: int = 12) -> Dict[str, object]:
        clean_label = str(label or "").strip()
        if clean_label not in self.labels:
            self.labels.append(clean_label)
        idx = self.labels.index(clean_label)
        x = self._to_tensor(pixels, size=size).squeeze(0)
        self.samples.append((x, idx))

        # Train on accumulated samples for fast adaptation
        batch_x = torch.stack([s[0] for s in self.samples[-64:]]).to(self.device)
        batch_y = torch.tensor([s[1] for s in self.samples[-64:]], dtype=torch.long, device=self.device)

        opt = torch.optim.Adam(self.parameters(), lr=5e-3)
        self.train()
        loss_val = 0.0
        for _ in range(max(1, steps)):
            opt.zero_grad()
            logits = self.forward(batch_x)[:, : max(1, len(self.labels))]
            loss = F.cross_entropy(logits, batch_y)
            loss.backward()
            opt.step()
            loss_val = float(loss.item())

        return {
            "label": clean_label,
            "totalClasses": len(self.labels),
            "loss": round(loss_val, 4),
        }

    @torch.no_grad()
    def predict(self, pixels: List[float], size: int = 16) -> Dict[str, object]:
        if not self.labels:
            return {"label": "unknown", "confidence": 0.0, "classes": 0}
        self.eval()
        x = self._to_tensor(pixels, size=size)
        logits = self.forward(x)[0, : len(self.labels)]
        probs = F.softmax(logits, dim=-1)
        conf, idx = torch.max(probs, dim=0)
        return {
            "label": self.labels[int(idx.item())],
            "confidence": round(float(conf.item()) * 100.0, 1),
            "classes": len(self.labels),
        }
