"""Metadata endpoints used to populate dashboard filters."""

from typing import Optional

from fastapi import APIRouter, Query

from app.api.deps import DbSession
from app.schemas.metadata import MetadataFiltersResponse
from app.services import metadata_service

router = APIRouter(tags=["Metadata"])


@router.get(
    "/metadata/filters",
    response_model=MetadataFiltersResponse,
    summary="Available states, districts, crops, seasons, and years",
)
def get_metadata_filters(
    db: DbSession,
    state_id: Optional[int] = Query(
        None,
        ge=1,
        description="Optionally limit the returned district list to one state.",
    ),
) -> MetadataFiltersResponse:
    """
    Filter options for dashboard controls. Districts include ``state_id`` so the
    frontend can implement dependent state -> district selection without extra calls.
    """
    return metadata_service.get_metadata_filters(db, state_id=state_id)
