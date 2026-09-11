import os
import sys
from pathlib import Path
from fastapi import FastAPI, File, HTTPException, UploadFile
from huggingface_hub import snapshot_download

app = FastAPI(title='IndicOCR service')
MODEL_NAME = os.getenv('INDICOCR_MODEL', 'bodhan-ai/indic-ocr')
MODEL_PATH = os.getenv('INDICOCR_MODEL_PATH')
DEVICE = os.getenv('INDICOCR_DEVICE', 'cpu')
parser = None
load_error = None

def get_parser():
    global parser, load_error
    if parser is not None:
        return parser
    if load_error is not None:
        raise RuntimeError(load_error)
    try:
        repo_path = MODEL_PATH or snapshot_download(MODEL_NAME)
        sys.path.insert(0, repo_path)
        from indic_ocr import IndicOCR
        parser = IndicOCR.from_pretrained(repo_path, device=DEVICE)
        return parser
    except Exception as error:
        load_error = f'IndicOCR could not be loaded: {error}'
        raise RuntimeError(load_error) from error

@app.get('/health')
def health():
    return {'ok': True, 'model': MODEL_NAME, 'device': DEVICE, 'loaded': parser is not None, 'error': load_error}

@app.post('/ocr')
async def extract_text(document: UploadFile = File(...)):
    source = await document.read()
    temp_path = Path(os.getenv('TEMP', '/tmp')) / f'indicocr-{document.filename}'
    try:
        temp_path.write_bytes(source)
        result = get_parser().parse(str(temp_path))
        blocks = result.get('blocks', [])
        text = result.get('markdown') or '\n'.join(block.get('text', '') for block in blocks if block.get('text'))
        confidences = [block.get('conf') for block in blocks if isinstance(block.get('conf'), (float, int))]
        return {'text': text, 'metadata': {'blocks': blocks, 'confidence': sum(confidences) / len(confidences) if confidences else None}}
    except Exception as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    finally:
        temp_path.unlink(missing_ok=True)
