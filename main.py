from fastapi import FastAPI
from qdrant_client import QdrantClient
from qdrant_client.models import Filter, FieldCondition, MatchValue
from datetime import datetime
from collections import Counter
from typing import Dict , List , Optional
from fastapi.middleware.cors import CORSMiddleware


# --- Configuration Qdrant distant (Qdrant Cloud ou VPS exposé en ligne)
QDRANT_URL = "https://336b7305-495f-4fcc-bb23-83c8a48918f3.eu-central-1-0.aws.cloud.qdrant.io"     # ← URL fournie par Qdrant Cloud ou votre domaine
QDRANT_API_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJhY2Nlc3MiOiJtIn0.MV6xVcSnca0DW1CNqTf0e_4Anl424tjNtFPn7IHzoEU"            # ← Clé d'API (si activée)
COLLECTION_NAME = "Data"

app = FastAPI()

client = QdrantClient(
    url=QDRANT_URL,
    api_key=QDRANT_API_KEY,
)

def get_all_points():
    hits = client.scroll(
        collection_name=COLLECTION_NAME,
        with_payload=True,
        limit=1000
    )
    return [point.payload for point in hits[0]]

def apply_filters(payloads: List[Dict], status: Optional[str], priority: Optional[str], type_: Optional[str]) -> List[Dict]:
    return [
        p for p in payloads
        if (not status or p["Metadata"].get("Status") == status)
        and (not priority or p["Metadata"].get("Priority") == priority)
        and (not type_ or p["Metadata"].get("Type") == type_)
    ]

@app.get("/kpis")
async def get_kpis(status: str = None, priority: str = None, type: str = None) -> Dict:
    payloads = get_all_points()
    payloads = apply_filters(get_all_points(), status, priority, type)

    total = len(payloads)

    open_statuses = {"suspended","to be realised","reviewed","Pending","ouverte","en cours"}
    closed_statuses = {
        "done", "closed", "resolved", "résolue", "fermée", "fini", "complete", "rejected", "released",
        "published", "delivered", "ready for doc team", "ready for testing", "waiting delivery",
        "no changes needed", "ready for qa", "with expert", "cancelled", "with dev", "approved bs",
        "in doc team drafting", "in test", "in review", "incident closed", "in qa", "ready for showcase",
        "in design", "ready for dev", "to be realised"
    }

    
    critical_priorities = {"bloqueur", "critique", "majeure"}

    open_count = 0
    closed_count = 0
    critical_count = 0

    for p in payloads:
        metadata = p.get("Metadata", {})
        s = metadata.get("Status", "").strip().lower()
        p = metadata.get("Priority", "").strip().lower()

        if s in open_statuses:
            open_count += 1
        else:
            closed_count += 1

        if p in critical_priorities:
            critical_count += 1

    return {
        "total": total,
        "opened": open_count,
        "closed": closed_count,
        "critical": critical_count
    }

@app.get("/status_distribution")
async def status_distribution(status: str = None, priority: str = None, type: str = None) -> Dict:
    payloads = get_all_points()
    payloads = apply_filters(get_all_points(), status, priority, type)
    counter = Counter(p["Metadata"].get("Status", "Unknown") for p in payloads)
    return dict(counter)



@app.get("/status_list", response_model=List[str])
async def get_Status_list():
    payloads = get_all_points()
    status_set = {p.get("Metadata", {}).get("Status", "Unknown") for p in payloads}  
    return sorted(status_set)    



@app.get("/priority_list", response_model=List[str])  
async def get_Priority_list():
    payloads = get_all_points()
    priority_set = {p.get("Metadata", {}).get("Priority", "Unknown") for p in payloads}
    return sorted(priority_set)


@app.get("/type_list", response_model=List[str])  
async def get_Type_list():
    payloads = get_all_points()
    type_set = {p.get("Metadata", {}).get("Type", "Unknown") for p in payloads}
    return sorted(type_set)



@app.get("/Key_description", response_model=List[Dict[str, str]])
async def get_Key_list():
    payloads = get_all_points()
    key_map = {}

    for p in payloads:
        key = p.get("Metadata", {}).get("Key", "Unknown")
        description = p.get("Description", "No description available.")
        summary = p.get("Summary", "No summary available.")

        if key not in key_map:
            key_map[key] = {
                "Description": description,
                "Summary": summary
            }

    return [
        {"Key": k, "Description": v["Description"], "Summary": v["Summary"]}
        for k, v in sorted(key_map.items())
    ]

@app.get("/tickets")
async def get_tickets(status: Optional[str] = None, priority: Optional[str] = None,type: Optional[str] = None):
    payloads = get_all_points()

    if status:
        payloads = [p for p in payloads if p.get("Metadata", {}).get("Status") == status]
    
    if priority:
        payloads = [p for p in payloads if p.get("Metadata", {}).get("Priority") == priority]

    if type:
        payloads = [p for p in payloads if p.get("Metadata", {}).get("Type") == type]
    
    return payloads

@app.get("/priority_levels")
async def priority_levels(status: str = None, priority: str = None, type: str = None) -> Dict:
    payloads = get_all_points()
    payloads = apply_filters(get_all_points(), status, priority, type)
    counter = Counter(p["Metadata"].get("Priority", "Unknown") for p in payloads)
    return dict(counter)


@app.get("/tickets_over_time")
async def tickets_over_time(status: str = None, priority: str = None, type: str = None):
    payloads = get_all_points()
    payloads = apply_filters(get_all_points(), status, priority, type)
    date_counts = Counter(p["Metadata"].get("Updated Date", "Unknown")[:10] for p in payloads)
    return sorted(date_counts.items())

@app.get("/type_distribution")
async def type_distribution(status: str = None, priority: str = None, type: str = None) -> Dict:
    payloads = get_all_points()
    payloads = apply_filters(get_all_points(), status, priority, type)
    counter = Counter(p["Metadata"].get("Type", "Unknown") for p in payloads)
    return dict(counter)

@app.get("/sample_data")
async def get_sample_data():
    payloads = get_all_points()
    
    return [
        {
            "Description": p.get("Description", "N/A"),
            "Summary": p.get("Summary", "N/A"),
            "Metadata": p.get("Metadata", {})
        }
        for p in payloads[:1000]
    ]

@app.get("/priority_status_matrix")
async def get_priority_status_matrix(status: str = None, priority: str = None, type: str = None):
    
    payloads = apply_filters(get_all_points(), status, priority, type)

   
    priorities = ["bloqueur", "critique", "majeure"]
    statuses = ["suspended", "to be realised", "reviewed", "pending", "ouverte", "en cours"]

    
    matrix = {p: {s: 0 for s in statuses} for p in priorities}

    # Remplir la matrice
    for p in payloads:
        p_priority = p.get("Metadata", {}).get("Priority", "").lower()
        p_status = p.get("Metadata", {}).get("Status", "").lower()

        if p_priority in matrix and p_status in matrix[p_priority]:
            matrix[p_priority][p_status] += 1

    return matrix


@app.get("/monthly_trends")
async def get_monthly_trends(status: str = None, priority: str = None, type: str = None):
    payloads = get_all_points()
    
    payloads = apply_filters(get_all_points(), status, priority, type)
        
    monthly_counts = Counter()
    for p in payloads:
        date_str = p["Metadata"].get("Updated Date", "")
        if date_str:
            try:
                # Extract year-month (e.g., "2023-07")
                month_key = date_str[:7]
                monthly_counts[month_key] += 1
            except:
                continue
    
    # Sort by month
    sorted_months = sorted(monthly_counts.items())
    
    # Convert to format expected by frontend
    return dict(sorted_months)  


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # À restreindre en production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
from fastapi.staticfiles import StaticFiles
app.mount("/", StaticFiles(directory="static", html=True), name="static")