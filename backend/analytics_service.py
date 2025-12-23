from sqlalchemy.orm import Session
from models import Event
from datetime import datetime
from typing import Optional

class AnalyticsService:
    """Simple analytics service that currently tracks and reads view_count on entities.

    Note: there is no dedicated Analytics table in models; this service focuses on
    incrementing the target model's `view_count` field (currently Event and Opportunity already
    have view_count). If you add an Analytics model later, you can extend this class.
    """
    def __init__(self, db: Session):
        self.db = db

    def track_view(self, entity_type: str, entity_id: int, user_id: Optional[int] = None, ip_address: Optional[str] = None) -> bool:
        """Increment the view_count for the given entity type/id.

        Returns True on success, False on failure.
        """
        try:
            if entity_type == "event":
                entity = self.db.query(Event).filter(Event.id == entity_id).first()
                if not entity:
                    return False
                current = getattr(entity, 'view_count', 0) or 0
                setattr(entity, 'view_count', current + 1)
                # commit the change
                self.db.add(entity)
                self.db.commit()
                self.db.refresh(entity)
                return True

            # Other entity types can be handled here in the future
            return False
        except Exception:
            try:
                self.db.rollback()
            except Exception:
                pass
            return False

    def get_view_count(self, entity_type: str, entity_id: int) -> int:
        """Return the view_count stored on the entity, or 0 if not present."""
        if entity_type == "event":
            entity = self.db.query(Event).filter(Event.id == entity_id).first()
            return getattr(entity, 'view_count', 0) or 0
        return 0