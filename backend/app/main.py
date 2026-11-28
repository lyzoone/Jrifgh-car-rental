from fastapi import FastAPI

app = FastAPI(title="JRIFGH API")


@app.get("/")
def home():
    return {"message": "JRIFGH API is running"}