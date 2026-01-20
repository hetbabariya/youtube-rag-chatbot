from youtube_transcript_api import YouTubeTranscriptApi, TranscriptsDisabled, NoTranscriptFound, VideoUnavailable
from langchain_core.documents import Document


def load_transcript(video_id: str, language: str = "en"):
    """Fetch transcript in preferred language (hi/en) with fallback.

    Prefers the requested language first, then falls back to English, then Hindi.
    """

    # Build language preference list without duplicates
    prefs = []
    for lang in [language or "en", "en", "hi"]:
        if lang not in prefs:
            prefs.append(lang)

    yt = YouTubeTranscriptApi()
    try:
        transcript = yt.fetch(video_id, languages=prefs)
    except (TranscriptsDisabled, NoTranscriptFound, VideoUnavailable) as e:
        raise e
    except Exception as e:
        raise e

    transcript_text = " ".join([snippet.text for snippet in transcript])
    return transcript_text

# print(load_transcript("Gfr50f6ZBvo"))
