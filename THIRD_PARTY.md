# Third-party components

- Three.js r180, including GLTFLoader and BufferGeometryUtils. [MIT notice](web/vendor/three/LICENSE).
- Google MediaPipe Tasks Vision 0.10.21, WebAssembly runtime and [Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker). [MediaPipe project](https://github.com/google-ai-edge/mediapipe), [Apache License 2.0](licenses/Apache-2.0.txt). The [model bundle](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) is provided separately from the original game assets and is not relicensed under MIT.
- Hand geometry adapted from the [MakeHuman base mesh](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj), released under CC0 in September 2020. Copyright (C) 2020 Data Collection AB, Joel Palmius and Jonas Hauquier.

The generated offline HTML packages the same dependencies, rewriting module URLs for offline use. Retain these notices when redistributing.

## Orange sound effects

`web/soft.wav` and `web/snap.wav` are short effects extracted from a recording. They are not covered by the project MIT license. To replace them with procedural effects, run `python3 orange_audio.py` followed by `python3 build.py`.
