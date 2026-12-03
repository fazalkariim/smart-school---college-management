import { EntityManager } from 'typeorm';

export interface TeacherScope {
  classIds: string[];
  sectionIds: string[];
}

// Teacher ko sirf wahi sections/classes dikhte hain jahan wo class teacher hai ya koi subject parhata hai
export async function loadTeacherScope(em: EntityManager, teacherId: string): Promise<TeacherScope> {
  const rows = (await em.query(
    `SELECT s.id, s.class_id
       FROM sections s
      WHERE s.deleted_at IS NULL
        AND (s.class_teacher_id = $1
             OR EXISTS (SELECT 1 FROM teaching_assignments t
                         WHERE t.section_id = s.id AND t.teacher_id = $1))`,
    [teacherId],
  )) as { id: string; class_id: string }[];

  return {
    sectionIds: rows.map((r) => r.id),
    classIds: [...new Set(rows.map((r) => r.class_id))],
  };
}
