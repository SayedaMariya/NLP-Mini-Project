export interface Entity {
  id: string;
  label: string;
  type: string;
}

export interface Relation {
  source: string; // Entity ID
  target: string; // Entity ID
  label: string; // e.g. "is_authored_by", "located_in"
}

export interface KnowledgeGraph {
  entities: Entity[];
  relations: Relation[];
}

export interface Triple {
  subject: string;
  relation: string;
  object: string;
  subjectType: string;
  objectType: string;
}
