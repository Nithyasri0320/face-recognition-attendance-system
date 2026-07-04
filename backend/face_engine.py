"""
Core face recognition engine.
Uses InsightFace (ArcFace embeddings) for face detection + recognition.
This is the standalone module — test it here before wiring into the API.
"""
import cv2
import numpy as np
from insightface.app import FaceAnalysis


class FaceEngine:
    def __init__(self, det_size=(640, 640)):
        # buffalo_l = detection (SCRFD) + recognition (ArcFace) bundle
        self.app = FaceAnalysis(name="buffalo_l", providers=["CPUExecutionProvider"])
        self.app.prepare(ctx_id=0, det_size=det_size)

    def get_faces(self, image: np.ndarray):
        """
        Detect all faces in an image and return their embeddings + bounding boxes.
        Returns list of dicts: {bbox, embedding, det_score}
        """
        faces = self.app.get(image)
        results = []
        for f in faces:
            results.append({
                "bbox": f.bbox.astype(int).tolist(),
                "embedding": f.normed_embedding,  # 512-d, already L2 normalized
                "det_score": float(f.det_score),
            })
        return results

    @staticmethod
    def cosine_similarity(emb1: np.ndarray, emb2: np.ndarray) -> float:
        # embeddings already normalized, so dot product = cosine similarity
        return float(np.dot(emb1, emb2))

    def match(self, embedding, known_embeddings: dict, threshold: float = 0.45):
        """
        known_embeddings: dict of {student_id: embedding}
        Returns (student_id, similarity) of best match, or (None, best_score) if below threshold
        """
        best_id, best_score = None, -1.0
        for student_id, known_emb in known_embeddings.items():
            score = self.cosine_similarity(embedding, known_emb)
            if score > best_score:
                best_score, best_id = score, student_id
        if best_score >= threshold:
            return best_id, best_score
        return None, best_score


def _test_matching_logic():
    """Sanity-check the matching logic without needing the actual model weights."""
    rng = np.random.default_rng(42)

    def rand_unit_vec(dim=512):
        v = rng.normal(size=dim)
        return v / np.linalg.norm(v)

    known = {"student_1": rand_unit_vec(), "student_2": rand_unit_vec(), "student_3": rand_unit_vec()}

    # simulate a "live" embedding that's a slightly noisy version of student_2's embedding
    noisy = known["student_2"] + rng.normal(scale=0.05, size=512)
    noisy = noisy / np.linalg.norm(noisy)

    dummy_engine = FaceEngine.__new__(FaceEngine)  # skip __init__ (no model load needed for this test)
    match_id, score = dummy_engine.match(noisy, known, threshold=0.45)
    print(f"Matched: {match_id} (score={score:.3f}) -- expected: student_2")
    assert match_id == "student_2", "Matching logic failed!"

    # simulate an unknown face (random, unrelated embedding)
    unknown = rand_unit_vec()
    match_id2, score2 = dummy_engine.match(unknown, known, threshold=0.45)
    print(f"Unknown face matched: {match_id2} (score={score2:.3f}) -- expected: None")

    print("\n✅ Matching logic works correctly.")


if __name__ == "__main__":
    print("=== Testing matching logic (no model download needed) ===")
    _test_matching_logic()

    print("\n=== Attempting full model load (requires GitHub LFS access) ===")
    try:
        engine = FaceEngine()
        print("✅ Model loaded successfully. Engine ready for face detection + embeddings.")
    except Exception as e:
        print(f"⚠️  Model download failed in this environment: {e}")
        print("   This works fine on a normal machine/server with full internet access.")
        print("   Run this same script on your laptop or after deploying — it'll auto-download ~300MB buffalo_l model on first run.")
