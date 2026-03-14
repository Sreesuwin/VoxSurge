import os
import json
import torch
import soundfile as sf
import logging
from typing import Optional, List
from speechbrain.inference.speaker import EncoderClassifier

logger = logging.getLogger(__name__)

# Temporary directory for uploaded audio files
TEMP_AUDIO_DIR = "./temp_audio"
os.makedirs(TEMP_AUDIO_DIR, exist_ok=True)

class VoiceAuthenticator:
    _instance = None
    _classifier = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(VoiceAuthenticator, cls).__new__(cls)
            cls._instance._load_model()
        return cls._instance

    def _load_model(self):
        # Loads the SpeechBrain Speaker Recognition model (ECAPA-TDNN trained on VoxCeleb)
        # This will download the model weights from HuggingFace on the first run.
        logger.info("Initializing SpeechBrain Voice Authentication Model...")
        try:
            # Setting run_opts={"device":"cuda"} or "cpu" as needed. Default is usually cpu if cuda not specified
            self._classifier = EncoderClassifier.from_hparams(
                source="speechbrain/spkrec-ecapa-voxceleb",
                savedir="pretrained_models/spkrec-ecapa-voxceleb"
            )
            logger.info("Voice model loaded successfully.")
        except Exception as e:
            logger.error(f"Failed to load Voice model: {e}")
            raise RuntimeError("Could not initialize SpeechBrain Voice Model")
    
    def extract_voiceprint(self, audio_file_path: str) -> List[float]:
        """
        Reads an audio file, processes it, and returns the 192-dimensional embedding vector
        serialized as a list of floats so it can be stored in the database as a JSON string.
        """
        if not self._classifier:
            self._load_model()
            
        try:
            # Load audio using soundfile (torchaudio 2.10+ requires torchcodec which may not be installed)
            data, fs = sf.read(audio_file_path)
            signal = torch.tensor(data, dtype=torch.float32).unsqueeze(0)  # Shape: (1, num_samples)

            # The ECAPA-TDNN expects audio at 16kHz (ffmpeg already converts, but handle just in case)
            if fs != 16000:
                import torchaudio
                resampler = torchaudio.transforms.Resample(orig_freq=fs, new_freq=16000)
                signal = resampler(signal)
            
            # Compute embeddings: shape [batch, 1, embedding_size]
            embeddings = self._classifier.encode_batch(signal)
            
            # Flatten to 1D and convert to Python float list for storage
            vector = embeddings.squeeze().tolist()
            return vector
            
        except Exception as e:
            logger.error(f"Error extracting voiceprint: {e}", exc_info=True)
            raise Exception(f"Voice extraction error: {type(e).__name__}: {e}")
            
    def compare_voiceprints(self, db_vector: List[float], new_vector: List[float], threshold: float = 0.25) -> bool:
        """
        Compares two voice vectors using Cosine Similarity.
        Threshold depends on the model. For ECAPA-TDNN, a common threshold is around 0.25 to 0.5.
        SpeechBrain's ECAPA typically uses Cosine Similarity.
        """
        # Convert lists back to PyTorch Tensors
        tensor1 = torch.tensor(db_vector).unsqueeze(0)  # Shape: (1, 192)
        tensor2 = torch.tensor(new_vector).unsqueeze(0)
        
        cos_sim = torch.nn.functional.cosine_similarity(tensor1, tensor2)
        score = cos_sim.item()
        logger.info(f"Voice Match Score: {score:.3f} (Threshold: {threshold})")
        
        return score >= threshold

# Global Singleton
voice_auth = VoiceAuthenticator()
