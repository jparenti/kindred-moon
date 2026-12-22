"""Turns a picture into the site's print look: flat shapes, crisp edges,
a muted pine-to-wheat palette with one clay accent, and stippled shading.

    python3 lithograph.py picture.png out.png [--size 2048] [--flatten 0.010]

Higher --flatten removes more detail. Needs numpy and opencv.
"""
import argparse

import cv2
import numpy as np
from numpy.fft import fft2, ifft2

GREENS = [(0, "#22332b"), (.18, "#2f4437"), (.38, "#505f47"), (.55, "#85865f"),
          (.72, "#bda878"), (.88, "#e2c593"), (1, "#f3dfb8")]
CLAYS = [(0, "#2b2f29"), (.2, "#4b3a2e"), (.4, "#87533a"), (.58, "#b57a50"),
         (.75, "#d3a272"), (.9, "#eccb99"), (1, "#f6e2bc")]


def ramp(tone, stops):
    """Look tones (0 to 1) up in a list of colours. Returns linear RGB."""
    rgb = np.array([[int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)] for _, c in stops]) ** 2.2
    at = [t for t, _ in stops]
    return np.stack([np.interp(tone, at, rgb[:, k]) for k in range(3)], -1)


def flatten(image, amount):
    """L0 gradient smoothing (Xu et al. 2011): keeps strong edges, drops the rest."""
    s = image.astype(np.float32) / 255
    h, w = s.shape[:2]
    fx = np.abs(1 - np.exp(-2j * np.pi * np.arange(w) / w)) ** 2
    fy = np.abs(1 - np.exp(-2j * np.pi * np.arange(h) / h)) ** 2
    edges = (fy[:, None] + fx[None])[..., None].astype(np.float32)
    source = fft2(s, axes=(0, 1))
    beta = 2 * amount
    while beta < 1e5:
        gx = np.roll(s, -1, 1) - s
        gy = np.roll(s, -1, 0) - s
        weak = (gx ** 2 + gy ** 2).sum(2) < amount / beta
        gx[weak] = 0
        gy[weak] = 0
        div = np.roll(gx, 1, 1) - gx + np.roll(gy, 1, 0) - gy
        s = np.real(ifft2((source + beta * fft2(div, axes=(0, 1))) / (1 + beta * edges), axes=(0, 1)))
        s = s.astype(np.float32)
        beta *= 2
    return (s.clip(0, 1) * 255).astype(np.uint8)


def lithograph(image, size=2048, amount=.010, tones=6, grain=.26, seed=5):
    small = cv2.resize(image, (round(image.shape[1] * 1024 / image.shape[0]), 1024), interpolation=cv2.INTER_CUBIC)
    flat = flatten(cv2.bilateralFilter(small, 9, 20, 7), amount)
    flat = cv2.resize(flat, (round(size * flat.shape[1] / flat.shape[0]), size), interpolation=cv2.INTER_CUBIC)
    flat = cv2.medianBlur(cv2.medianBlur(flat, 9), 7)

    lab = cv2.cvtColor(flat.astype(np.float32) / 255, cv2.COLOR_BGR2LAB)
    tone = lab[..., 0] / 100
    low, high = np.percentile(tone[::4, ::4], [2, 98])
    tone = ((tone - low) / (high - low)).clip(0, 1) ** .85
    warm = (1 / (1 + np.exp(-(lab[..., 1] - 5) / 2.2)))[..., None]  # skin, clothes, clay pots

    # Shift the steps so the big flat areas land inside a tone, not between two.
    sample = tone[::4, ::4] * tones
    shift = min(np.arange(-.5, .5, .05), key=lambda p: np.abs(sample + p - np.floor(sample + p + .5)).mean())

    # One tone breaks up into the next as dots, the way a stippled print does.
    dots = cv2.GaussianBlur(np.random.default_rng(seed).normal(size=tone.shape).astype(np.float32), (0, 0), 1.15)
    dots /= dots.std()
    step = ((np.floor(tone * tones + shift + .5 + dots * grain) - shift) / tones).clip(0, 1)
    tone = (step * .82 + tone * .18 + dots * .01).clip(0, 1)

    rgb = ramp(tone, GREENS) * (1 - warm) + ramp(tone, CLAYS) * warm
    return (rgb.clip(0, 1) ** (1 / 2.2) * 255).astype(np.uint8)[..., ::-1]


if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("picture")
    args.add_argument("out")
    args.add_argument("--size", type=int, default=2048, help="height in pixels")
    args.add_argument("--flatten", type=float, default=.010)
    a = args.parse_args()
    cv2.imwrite(a.out, lithograph(cv2.imread(a.picture), a.size, a.flatten))
