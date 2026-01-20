import os
from dotenv import load_dotenv
from pydantic_settings import BaseSettings
from pydantic import Field
load_dotenv()

class Config(BaseSettings):
    HUGGINGFACEHUB_ACCESS_TOKEN: str = Field(os.getenv("HUGGINGFACEHUB_ACCESS_TOKEN"))
    GROQ_API_KEY: str = Field(os.getenv("GROQ_API_KEY"))

config = Config()

