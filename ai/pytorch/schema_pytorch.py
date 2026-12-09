"""
Nan AI - PyTorch McCauley Neural Schema Engine
Differentiable Item -> Schema -> Action -> Goal network with Global Workspace Spotlight,
System Gain (Eq. 9.1), and Reinforcement Learning (RL) autograd updates.
"""

from typing import Dict, List, Optional
import torch
import torch.nn as nn
import torch.nn.functional as F

ITEM_NAMES = [
    "sensory_text", "sensory_math", "sensory_code", "sensory_image",
    "context_memory", "goal_help", "goal_accuracy", "goal_creativity",
]
SCHEMA_NAMES = [
    "schema_chat", "schema_math", "schema_code", "schema_knowledge",
    "schema_formula", "schema_vision", "schema_image_gen", "schema_memory",
]


def compute_gain(num_nodes: int) -> float:
    return round(1.0 / (1.0 + 4.0 / max(1, num_nodes)), 3)


class PyTorchNeuralSchema(nn.Module):
    def __init__(self, n_items: int = 8, n_schemas: int = 8):
        super().__init__()
        self.n_items = n_items
        self.n_schemas = n_schemas
        self.item_to_schema = nn.Linear(n_items, n_schemas)
        self.schema_to_goal = nn.Linear(n_schemas, 4)

        with torch.no_grad():
            # Identity-biased initialization so each sensory/schema pathway starts aligned
            self.item_to_schema.weight.copy_(torch.eye(n_schemas, n_items) * 1.6 + 0.1)
            self.item_to_schema.bias.zero_()

        self.cycle = 0
        self.total_nodes = n_items + n_schemas + 4
        self.last_schema_idx = 0
        self.last_input: Optional[torch.Tensor] = None
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.to(self.device)

    def _encode_sensory(self, sensory: Dict[str, float]) -> torch.Tensor:
        vec = [float(sensory.get(name, 0.0)) for name in ITEM_NAMES]
        return torch.tensor([vec], dtype=torch.float32, device=self.device)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.item_to_schema(x)

    @torch.no_grad()
    def run_cycle(self, sensory: Dict[str, float]) -> Dict[str, object]:
        self.eval()
        self.cycle += 1
        x = self._encode_sensory(sensory)
        self.last_input = x
        logits = self.forward(x)[0]
        probs = F.softmax(logits, dim=-1)
        conf, idx = torch.max(probs, dim=0)
        self.last_schema_idx = int(idx.item())
        return {
            "cycle": self.cycle,
            "spotlightSchema": SCHEMA_NAMES[self.last_schema_idx],
            "confidence": round(float(conf.item()), 3),
            "gain": compute_gain(self.total_nodes),
            "totalNodes": self.total_nodes,
        }

    def apply_reward(self, delta: float, schema_idx: Optional[int] = None) -> Dict[str, object]:
        self.cycle += 1
        target_idx = self.last_schema_idx if schema_idx is None else int(schema_idx) % self.n_schemas
        x = self.last_input if self.last_input is not None else torch.ones((1, self.n_items), device=self.device) * 0.25

        opt = torch.optim.SGD(self.parameters(), lr=0.08)
        self.train()
        opt.zero_grad()
        logits = self.forward(x)
        log_probs = F.log_softmax(logits, dim=-1)
        # Positive reward reinforces chosen schema; negative reward pushes away
        loss = -float(delta) * log_probs[0, target_idx]
        loss.backward()
        opt.step()

        if delta < 0:
            self.total_nodes += 1  # Spin-off schema node on negative reward

        return {
            "cycle": self.cycle,
            "reward": delta,
            "spotlightSchema": SCHEMA_NAMES[target_idx],
            "gain": compute_gain(self.total_nodes),
            "totalNodes": self.total_nodes,
        }
