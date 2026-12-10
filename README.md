# VisionAI Studio — Wan 2.2 Android client

This is a working Android client and FastAPI connector scaffold. It is **not a bundled Wan 2.2 model**. Wan 2.2 inference is too large for an ordinary Android phone and requires a separate GPU host. With Android-only hardware and a zero budget, the app can be installed and used in demo/configuration mode, but real video generation will not run until a compatible GPU service is available.

## Build APK without owning a computer

1. Create a GitHub account and a new **public or private** repository.
2. Upload the contents of this folder to the repository (GitHub mobile app or github.com in browser).
3. GitHub Actions workflow `.github/workflows/android-apk.yml` builds a debug APK.
4. Open the repository's **Actions** tab, open the latest successful `Build Android APK` run, and download the `visionai-studio-debug-apk` artifact.
5. Extract the ZIP on your Android phone and install the APK. You may need to allow installation from your browser/files app.

GitHub-hosted build minutes are subject to account limits and availability. The workflow does not run Wan inference.

## Local desktop build (if a computer becomes available)

Install Node.js LTS, Android Studio and Android SDK, then run:

```bash
npm install
npx cap add android
npx cap sync android
npx cap open android
```

In Android Studio, wait for Gradle sync, choose **Build > Build Bundle(s) / APK(s) > Build APK(s)**. The debug APK is under `android/app/build/outputs/apk/debug/`.

## Backend

```bash
cd backend
python -m venv .venv
# activate the virtual environment
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
```

The backend exposes `/health` and `/api/generate`. The generation route deliberately returns a clear not-configured response until a provider-specific adapter is implemented. Different Wan 2.2 hosting providers expose different API schemas; configure one only after obtaining its documented endpoint and credentials. Keep credentials on the server, never in the APK.

## Wan 2.2

Official source and model instructions: https://github.com/Wan-Video/Wan2.2

The model weights are open-source, but compute is not free. Do not assume a free hosted API or unlimited free GPU. For local self-hosting, follow the official installation and hardware requirements in the repository.
\n\n## Start-frame + end-frame mode\n\nThe Android UI accepts two images in `flf2v` mode and sends them as `start_frame_data_url` and `end_frame_data_url`. A compatible backend adapter must map them to a ComfyUI workflow such as the Wan 2.2 14B first/last-frame workflow (`WanFirstLastFrameToVideo`). This is a ComfyUI workflow using Wan 2.2 I2V experts; the official dedicated FLF2V checkpoint is Wan2.1-FLF2V-14B, not a standalone Wan2.2-FLF2V checkpoint. See https://docs.comfy.org/tutorials/video/wan/wan2_2 and https://github.com/Wan-Video/Wan2.1.\n