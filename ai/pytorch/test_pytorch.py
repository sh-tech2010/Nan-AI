"""
Verification suite for Nan AI's PyTorch backend (Transformer LLM, Vision CNN, Neural Schema).
"""

import os
import sys
import tempfile

_PT_LIBS = os.path.join(os.path.dirname(__file__), ".pt")
if os.path.isdir(_PT_LIBS) and _PT_LIBS not in sys.path:
    sys.path.insert(0, _PT_LIBS)

import torch

from image_gen_pytorch import PyTorchImageGenerator
from llm_pytorch import PyTorchTransformerLLM
from schema_pytorch import PyTorchNeuralSchema
from vision_pytorch import VisionCNN


def run_tests() -> None:
    print(f"Testing Nan AI PyTorch Backend (torch={torch.__version__})")

    # 1. Transformer LLM training, loss reduction, conversational replies & checkpointing
    llm = PyTorchTransformerLLM(vocab_size=512, d_model=64, n_layers=2, n_heads=4, n_kv_heads=2, d_ff=128)
    samples = [
        {"prompt": "hello", "response": "Hello! I am Nan AI on PyTorch. How can I help you today?"},
        {"prompt": "who are you", "response": "I am Nan AI powered by PyTorch tensors."},
        {"prompt": "i feel burned out", "response": "Burnout is a signal to pause and recharge. Step back and give your mind real rest."},
        {"prompt": "how can i become smarter", "response": "Practice active recall every day, ask why things work, and learn from mistakes."},
    ]
    r1 = llm.train_samples(samples, epochs=2, lr=5e-3)
    r2 = llm.train_samples(samples, epochs=25, lr=5e-3)
    assert r2["loss"] is not None and r2["loss"] < r1["loss"], f"Expected loss to decrease: {r1['loss']} -> {r2['loss']}"
    gen = llm.generate("i feel burned out", max_new_tokens=20, temperature=0.3)
    assert "burnout" in gen.lower() or "recharge" in gen.lower(), f"Expected helpful conversational reply, got: {gen}"
    novel = llm.generate("my cat knocked over my coffee while studying", max_new_tokens=20, temperature=0.3)
    assert len(novel.split()) >= 6, f"Expected meaningful novel reply, got: {novel}"

    with tempfile.TemporaryDirectory() as tmp:
        ckpt_path = os.path.join(tmp, "test_llm.pt")
        llm.save_checkpoint(ckpt_path)
        reloaded = PyTorchTransformerLLM.load_checkpoint(ckpt_path)
        assert reloaded is not None and reloaded.train_steps == llm.train_steps

    # 2. Vision CNN teach & predict
    cnn = VisionCNN(max_classes=16)
    blank_box = [1.0 if (4 <= i % 16 <= 11 and 4 <= i // 16 <= 11) else 0.0 for i in range(256)]
    cross = [1.0 if (i % 16 == 8 or i // 16 == 8) else 0.0 for i in range(256)]
    cnn.teach("square", blank_box, size=16, steps=15)
    cnn.teach("cross", cross, size=16, steps=20)
    pred = cnn.predict(blank_box, size=16)
    assert pred["label"] == "square", f"Expected 'square', got {pred}"

    # 3. McCauley Neural Schema RL update
    schema = PyTorchNeuralSchema()
    c1 = schema.run_cycle({"sensory_math": 0.9, "goal_accuracy": 0.8})
    assert 0 <= c1["gain"] <= 1
    c2 = schema.apply_reward(-1.0)
    assert c2["totalNodes"] > c1["totalNodes"], "Expected spin-off node on negative reward"

    # 4. PyTorch Neural Photorealistic Image Generator: teach, default 512x512, HD 1280x720, 4K 3840x2160 & Img2Img
    img_gen = PyTorchImageGenerator(epochs=16)
    taught_img = img_gen.teach_concept("crimson_nebula", "deep red cosmic stars and glowing nebula")
    assert taught_img["loss"] is not None and taught_img["concepts"] >= 9
    default_img = img_gen.generate("sunset over ocean")
    assert default_img["width"] == 512 and default_img["height"] == 512, f"Expected 512x512 default, got {default_img['width']}x{default_img['height']}"
    hd_img = img_gen.generate("hd mountain vista")
    assert hd_img["width"] == 1280 and hd_img["height"] == 720, f"Expected 1280x720 HD, got {hd_img['width']}x{hd_img['height']}"
    out_img = img_gen.generate("4k sunset over ocean and mountains", width=320, height=180)
    assert out_img["width"] >= 1920 and out_img["height"] >= 1080
    assert out_img["dataUrl"].startswith("data:image/png;base64,")

    edited_img = img_gen.edit_image(out_img["dataUrl"], "improve this image", mode="improve")
    assert edited_img["dataUrl"].startswith("data:image/png;base64,")
    assert edited_img["width"] == out_img["width"] and edited_img["height"] == out_img["height"]

    dress_img = img_gen.edit_image(out_img["dataUrl"], "change dress to red suit", mode="dress")
    assert dress_img["dataUrl"].startswith("data:image/png;base64,")

    full_body_img = img_gen.edit_image(default_img["dataUrl"], "change the dress and make her show the full body in the frame", mode="dress")
    assert full_body_img["height"] > full_body_img["width"], f"Expected tall portrait full-body frame, got {full_body_img['width']}x{full_body_img['height']}"

    anim_img = img_gen.generate("animated solar system")
    assert anim_img.get("animated") is True and anim_img.get("frames", 0) >= 8
    assert anim_img["dataUrl"].startswith("data:image/gif;base64,")

    print(
        f"All PyTorch tests passed! LLM params={llm.count_parameters():,}, "
        f"loss {r1['loss']}->{r2['loss']}, gen='{gen}', vision={pred['label']} ({pred['confidence']}%), "
        f"schema_gain={c2['gain']}, img_scene={out_img['scene']} ({out_img['width']}x{out_img['height']})"
    )


if __name__ == "__main__":
    run_tests()
