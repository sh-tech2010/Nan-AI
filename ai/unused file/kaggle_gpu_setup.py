"""
Nan AI - Kaggle / Colab GPU Backend Launcher
Run this in a Kaggle Notebook (with GPU T4 / P100 + Internet ON) after uploading
or cloning your `ai/` folder to `/kaggle/working/Website` (or adjust `SERVER_PATH`).
It installs dependencies, starts `ai/pytorch/server.py` on CUDA GPU (port 8001),
and prints a public Cloudflare Tunnel URL to paste into Nan AI's Remote GPU box.
"""

import os
import re
import subprocess
import time
import urllib.request

SERVER_PATH = "/kaggle/working/Website/ai/pytorch/server.py"
CLOUDFLARED_PATH = "/tmp/cloudflared"


def main():
    print("1/3 Installing GPU dependencies...")
    subprocess.run(
        [
            "pip", "install", "-q",
            "diffusers", "transformers", "accelerate", "safetensors",
            "imageio", "imageio-ffmpeg", "insightface", "onnxruntime-gpu",
            "opencv-python-headless",
        ],
        check=True,
    )

    if not os.path.exists(CLOUDFLARED_PATH):
        print("2/3 Downloading cloudflared...")
        urllib.request.urlretrieve(
            "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64",
            CLOUDFLARED_PATH,
        )
        os.chmod(CLOUDFLARED_PATH, 0o755)

    if not os.path.exists(SERVER_PATH):
        raise FileNotFoundError(
            f"Could not find {SERVER_PATH}. Upload your Website/ai folder to /kaggle/working/Website first."
        )

    print("3/3 Starting Nan AI GPU Server on port 8001...")
    subprocess.Popen(["python3", SERVER_PATH])
    time.sleep(4)

    print("Opening Cloudflare Tunnel (copy the https://...trycloudflare.com URL below):")
    proc = subprocess.Popen(
        [CLOUDFLARED_PATH, "tunnel", "--no-autoupdate", "--url", "http://127.0.0.1:8001"],
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
    )
    for raw_line in iter(proc.stdout.readline, b""):
        line = raw_line.decode("utf-8", errors="ignore").strip()
        m = re.search(r"(https://[a-zA-Z0-9.-]+\.trycloudflare\.com)", line)
        if m:
            print(f"\n>>> PASTE THIS IN NAN AI (Connect GPU): {m.group(1)} <<<\n")


if __name__ == "__main__":
    main()
