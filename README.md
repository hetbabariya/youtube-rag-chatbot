# YouTube RAG Chatbot 🎥💬

An intelligent Chrome extension that enables you to have interactive conversations with YouTube videos using Retrieval-Augmented Generation (RAG) and LangChain. Simply open any YouTube video and start asking questions about its content!

## 🌟 Features

- **🎯 Real-time Video Detection**: Automatically detects the currently playing YouTube video (supports standard videos, shorts, and embeds)
- **💬 Intelligent Q&A**: Ask questions about video content and get accurate, context-aware answers
- **🧠 RAG Architecture**: Uses advanced retrieval-augmented generation for precise responses based on video transcripts
- **🌐 Multi-language Support**: Supports English and Hindi transcripts with automatic fallback
- **💾 Persistent Chat History**: Maintains conversation history for each video across sessions
- **🔄 Multi-video Management**: Switch between recent videos and continue previous conversations
- **⚡ Fast Embeddings**: Leverages HuggingFace's efficient embedding models for quick semantic search
- **🚀 Powerful LLM**: Uses Groq's high-performance API with Qwen3-32B model for intelligent responses

## 🏗️ Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Chrome Extension                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Popup UI   │  │   Content    │  │  Background  │      │
│  │              │  │   Script     │  │   Service    │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                 │                  │               │
└─────────┼─────────────────┼──────────────────┼──────────────┘
          │                 │                  │
          └─────────────────┴──────────────────┘
                            │
                            ▼
          ┌─────────────────────────────────────┐
          │      FastAPI Backend (Port 8000)    │
          │                                     │
          │  ┌────────────────────────────┐    │
          │  │     API Routes             │    │
          │  │  • /ingest - Process video │    │
          │  │  • /ask - Answer questions │    │
          │  └─────────────┬──────────────┘    │
          │                │                    │
          │  ┌─────────────▼──────────────┐    │
          │  │   RAG Pipeline             │    │
          │  │                            │    │
          │  │  1. YouTube Transcript     │    │
          │  │     Loader                 │    │
          │  │  2. Text Chunking          │    │
          │  │  3. Vector Embeddings      │    │
          │  │  4. ChromaDB Storage       │    │
          │  │  5. Similarity Search      │    │
          │  │  6. LLM Response           │    │
          │  └────────────────────────────┘    │
          │                                     │
          └─────────────────────────────────────┘
                            │
          ┌─────────────────┴─────────────────┐
          │                                   │
          ▼                                   ▼
┌──────────────────────┐          ┌──────────────────────┐
│  HuggingFace         │          │  Groq API            │
│  Embeddings          │          │  (Qwen3-32B)         │
│  (all-MiniLM-L6-v2)  │          │                      │
└──────────────────────┘          └──────────────────────┘
```

### Technology Stack

#### Backend
- **Framework**: FastAPI - Modern, fast web framework for building APIs
- **LLM Provider**: Groq - Ultra-fast inference with Qwen3-32B model
- **Embeddings**: HuggingFace `sentence-transformers/all-MiniLM-L6-v2`
- **Vector Database**: ChromaDB - Efficient similarity search and storage
- **RAG Framework**: LangChain - Orchestration of the RAG pipeline
- **Transcript API**: youtube-transcript-api - Fetches video transcripts

#### Chrome Extension
- **Manifest Version**: V3
- **UI**: Vanilla HTML/CSS/JavaScript
- **Storage**: Chrome Storage API for chat history persistence
- **Communication**: Chrome Runtime Messaging API

## 📋 Prerequisites

- Python 3.8 or higher
- Google Chrome browser
- HuggingFace account (for embeddings)
- Groq API account (for LLM access)

## 🚀 Installation & Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd project
```

### 2. Backend Setup

#### Install Dependencies

```bash
cd backend
python -m venv venv

# On Windows
venv\Scripts\activate

# On macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
```

#### Configure Environment Variables

Create a `.env` file in the `backend` directory:

```env
HUGGINGFACEHUB_ACCESS_TOKEN=your_huggingface_token_here
GROQ_API_KEY=your_groq_api_key_here
```

**How to get API keys:**

- **HuggingFace Token**: 
  1. Visit [HuggingFace Settings](https://huggingface.co/settings/tokens)
  2. Create a new access token
  3. Copy and paste into `.env`

- **Groq API Key**:
  1. Visit [Groq Console](https://console.groq.com/)
  2. Sign up/login and navigate to API Keys
  3. Create a new API key
  4. Copy and paste into `.env`

#### Start the Backend Server

```bash
cd backend
python -m app.main
```

The server will start at `http://localhost:8000`

### 3. Chrome Extension Setup

#### Load the Extension

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right corner)
3. Click **Load unpacked**
4. Select the `extension` folder from the project directory
5. The YouTube Chatbot extension should now appear in your extensions list

#### Verify Installation

- You should see the extension icon in your Chrome toolbar
- Click it to open the popup interface

## 📖 Usage Guide

### Basic Workflow

1. **Start the Backend Server**
   ```bash
   cd backend
   python -m app.main
   ```

2. **Open a YouTube Video**
   - Navigate to any YouTube video in Chrome
   - The extension will automatically detect the video ID

3. **Open the Extension Popup**
   - Click the extension icon in your toolbar
   - You'll see the detected video ID displayed

4. **Ask Questions**
   - Type your question in the input field
   - Click "Send" or press Enter
   - The system will:
     - Automatically ingest the video transcript (first time only)
     - Retrieve relevant context from the transcript
     - Generate an intelligent answer using the LLM

5. **Continue the Conversation**
   - Chat history is maintained for context-aware responses
   - Switch between recent videos using the dropdown
   - Clear conversation history with the ✕ button

### Advanced Features

#### Multi-language Support

- Use the language selector to choose between English and Hindi
- The system will attempt to fetch transcripts in your preferred language
- Automatic fallback to available languages if preferred isn't available

#### Video Switching

- The extension remembers up to 20 recent videos
- Use the video dropdown to switch between them
- Each video maintains its own separate chat history

#### Chat History Management

- Conversations are automatically saved locally
- Up to 80 messages per video are retained
- Click the ✕ button to clear history for the current video

## 🔧 API Endpoints

### POST `/ingest`

Processes a YouTube video and stores its transcript in the vector database.

**Request Body:**
```json
{
  "video_id": "dQw4w9WgXcQ",
  "language": "en"
}
```

**Response:**
```json
{
  "message": "Ingested successfully"
}
```

### POST `/ask`

Asks a question about a video and returns an AI-generated answer.

**Request Body:**
```json
{
  "video_id": "dQw4w9WgXcQ",
  "question": "What is this video about?",
  "chat_history": [
    {
      "role": "user",
      "content": "Previous question"
    },
    {
      "role": "assistant",
      "content": "Previous answer"
    }
  ],
  "language": "en"
}
```

**Response:**
```json
{
  "response": "This video is about..."
}
```

## 📁 Project Structure

```
project/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── routes.py          # FastAPI route handlers
│   │   ├── chains/
│   │   │   └── rag_chain.py       # RAG chain implementation
│   │   ├── chunking/
│   │   │   └── splitter.py        # Text chunking logic
│   │   ├── embeddings/
│   │   │   └── embeddings.py      # HuggingFace embeddings
│   │   ├── loaders/
│   │   │   └── youtube.py         # YouTube transcript loader
│   │   ├── schemas/
│   │   │   └── chat.py            # Pydantic models
│   │   ├── vectorstore/
│   │   │   └── chroma.py          # ChromaDB operations
│   │   ├── chroma_db/             # Persisted vector database
│   │   ├── config.py              # Configuration management
│   │   └── main.py                # FastAPI application entry
│   ├── requirements.txt           # Python dependencies
│   └── .env                       # Environment variables (create this)
├── extension/
│   ├── src/
│   │   ├── popup/
│   │   │   ├── popup.html         # Extension popup UI
│   │   │   ├── popup.css          # Popup styling
│   │   │   └── popup.js           # Popup logic
│   │   ├── background.js          # Background service worker
│   │   └── contentScript.js       # YouTube page content script
│   └── manifest.json              # Extension configuration
└── README.md                      # This file
```

## 🔍 How It Works

### 1. Video Detection
- Content script monitors YouTube pages for video IDs
- Supports standard watch URLs, shorts, and embeds
- Background service worker maintains video-to-tab mapping

### 2. Transcript Ingestion
- Fetches transcript using `youtube-transcript-api`
- Splits transcript into chunks (1000 chars, 200 overlap)
- Generates embeddings using HuggingFace model
- Stores in ChromaDB with video-specific collections

### 3. Question Answering
- User question is embedded and compared to stored chunks
- Top 5 most relevant chunks are retrieved
- LLM receives question + context + chat history
- Generates contextual answer based on transcript content

### 4. Chat History
- Last 12 messages are included for context
- Stored locally in Chrome storage
- Separate history per video

## ⚙️ Configuration

### Chunking Parameters

Modify in `backend/app/chunking/splitter.py`:

```python
splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000,      # Characters per chunk
    chunk_overlap=200     # Overlap between chunks
)
```

### Embedding Model

Change in `backend/app/embeddings/embeddings.py`:

```python
embedding = HuggingFaceEmbeddings(
    model_name='sentence-transformers/all-MiniLM-L6-v2'
)
```

### LLM Model

Modify in `backend/app/chains/rag_chain.py`:

```python
llm = init_chat_model(
    temperature=0.7,
    model="qwen/qwen3-32b",
    model_provider="groq"
)
```

### Retrieval Settings

Adjust in `backend/app/api/routes.py`:

```python
context = vectorstore.similarity_search(payload.question, k=5)  # Top 5 chunks
```

## 🐛 Troubleshooting

### Backend Issues

**Problem**: `ModuleNotFoundError`
- **Solution**: Ensure virtual environment is activated and dependencies are installed
  ```bash
  pip install -r requirements.txt
  ```

**Problem**: `GROQ_API_KEY not found`
- **Solution**: Create `.env` file in `backend` directory with your API keys

**Problem**: `TranscriptsDisabled` error
- **Solution**: The video doesn't have transcripts available. Try a different video.

### Extension Issues

**Problem**: Extension doesn't detect video
- **Solution**: Refresh the YouTube page and ensure you're on a video page (not homepage)

**Problem**: "No YouTube video detected"
- **Solution**: Make sure you're on a YouTube video page and the extension has permissions

**Problem**: Backend connection failed
- **Solution**: Verify backend is running on `http://localhost:8000`

### Performance Issues

**Problem**: Slow first response
- **Solution**: First ingestion downloads embedding model (~80MB). Subsequent requests are faster.

**Problem**: Out of memory
- **Solution**: Reduce `chunk_size` or clear old video collections from `chroma_db/`

## 🙏 Acknowledgments

- **LangChain** - RAG framework
- **Groq** - Ultra-fast LLM inference
- **HuggingFace** - Embedding models
- **ChromaDB** - Vector database
- **YouTube Transcript API** - Transcript fetching


**Built with ❤️ using RAG, LangChain, and modern AI technologies**
