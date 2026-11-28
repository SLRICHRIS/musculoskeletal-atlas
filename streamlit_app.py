from pathlib import Path

import streamlit as st

from atlas import APP_NAME
from atlas.document import render_document

ROOT = Path(__file__).resolve().parent
st.set_page_config(
    page_title=f"{APP_NAME} · Musculoskeletal simulation",
    page_icon=str(ROOT / "atlas/assets/mark.png"),
    layout="wide",
    initial_sidebar_state="collapsed",
)
# Keep Streamlit's controls available while giving the 3D workspace the full page width.
st.html("""
<style>
[data-testid="stMainBlockContainer"] {max-width: 100%; padding: 0 0 1.5rem;}
[data-testid="stHeader"], [data-testid="stToolbar"] {height: 2.5rem; min-height: 2.5rem;}
[data-testid="stHeader"] {background: #f7f7f0;}
[data-testid="stMain"] {position: absolute; inset: 2.5rem 0 0; height: auto;}
[data-testid="stAppViewContainer"], [data-testid="stApp"] {background: #f7f7f0;}
[data-testid="stVerticalBlock"] {gap: 0;}
</style>
""")
# Each page load reads the deployed assets. Interactive redraws happen inside the iframe.
st.iframe(render_document(), height="content", alt=f"{APP_NAME} interactive anatomy and pregnancy workspace")
