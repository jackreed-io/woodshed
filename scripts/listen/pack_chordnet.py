"""
Pack the chord model's numbers for the app: python3 pack_chordnet.py large.npz public/models/chords.bin

The model is BTC (Park et al., "A Bi-Directional Transformer for Musical Chord Recognition",
ISMIR 2019, github.com/jayg996/BTC-ISMIR19, MIT licence). Only its numbers are used: the code that
runs them is ours (src/theory/hear/chordNet.ts). Each row of a matrix becomes 8-bit whole numbers
with one scale, so 12 MB becomes 3 MB. Order: see `readNet` in chordNet.ts.
"""
import sys
import numpy as np

W = np.load(sys.argv[1])
out = []


def raw(k):
    out.append(W[k].astype("<f4").tobytes())


def q8(k):
    m = W[k].reshape(W[k].shape[0], -1)  # a row per output
    s = np.abs(m).max(1) / 127 + 1e-12
    out.append(s.astype("<f4").tobytes())
    b = np.round(m / s[:, None]).astype(np.int8).tobytes()
    out.append(b + b"\0" * (-len(b) % 4))


out.append(np.array([W["mean"], W["std"]], "<f4").tobytes())
q8("self_attn_layers.embedding_proj.weight")
for l in range(8):
    p = f"self_attn_layers.self_attn_layers.{l}."
    for b in ("attn_block", "backward_attn_block"):
        q = p + b + "."
        raw(q + "layer_norm_mha.gamma"), raw(q + "layer_norm_mha.beta")
        for n in ("query", "key", "value", "output"):
            q8(q + f"multi_head_attention.{n}_linear.weight")
        raw(q + "layer_norm_ffn.gamma"), raw(q + "layer_norm_ffn.beta")
        for i in (0, 1):
            c = q + f"positionwise_convolution.layers.{i}.conv."
            q8(c + "weight"), raw(c + "bias")
    q8(p + "linear.weight"), raw(p + "linear.bias")
raw("self_attn_layers.layer_norm.gamma"), raw("self_attn_layers.layer_norm.beta")
q8("output_layer.output_projection.weight"), raw("output_layer.output_projection.bias")
open(sys.argv[2], "wb").write(b"".join(out))
