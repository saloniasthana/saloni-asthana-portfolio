import { describe, expect, it } from 'vitest';
import { achievements, allProjects, disciplines, experience, placeIds, profile, projects, resolveRef } from '../../src/data';
import { diagrams } from '../../src/data/diagrams';

const unique = (ids: string[]) => new Set(ids).size === ids.length;

describe('content data', () => {
  it('has unique ids everywhere', () => {
    expect(unique(allProjects.map((p) => p.id))).toBe(true);
    expect(unique(experience.map((e) => e.id))).toBe(true);
    expect(unique(achievements.map((a) => a.id))).toBe(true);
    expect(unique(disciplines.map((d) => d.id))).toBe(true);
    expect(placeIds).toEqual(['hall', 'crystals', 'stairs', 'archives', 'achievements', 'owl']);
  });

  it('links every "used in" to a published project or an experience entry', () => {
    for (const d of disciplines)
      for (const s of d.skills)
        for (const id of s.usedIn ?? []) expect(resolveRef(id), `${s.name} → ${id}`).not.toBeNull();
  });

  it('draws diagrams only for real projects, with arrows between real boxes', () => {
    const projectIds = new Set(allProjects.map((p) => p.id));
    for (const [id, d] of Object.entries(diagrams)) {
      expect(projectIds.has(id), id).toBe(true);
      const nodes = new Set(d.nodes.map((n) => n.id));
      expect(nodes.size, `${id}: duplicate node`).toBe(d.nodes.length);
      for (const e of d.edges) {
        expect(nodes.has(e.from), `${id}: ${e.from}`).toBe(true);
        expect(nodes.has(e.to), `${id}: ${e.to}`).toBe(true);
      }
    }
  });

  it('uses only https links and site-relative files', () => {
    const links = [
      ...Object.values(profile.links),
      ...allProjects.flatMap((p) => [p.links.github, p.links.demo]),
      ...achievements.map((a) => a.link),
    ].filter((l): l is string => !!l);
    for (const l of links) expect(l, l).toMatch(/^https:\/\//);
    expect(profile.resume).toMatch(/^\/.+\.pdf$/);
    for (const a of achievements) if (a.certificate) expect(a.certificate).toMatch(/^\/certificates\//);
  });

  it('keeps drafts out of what visitors see', () => {
    expect(projects.every((p) => p.status === 'published')).toBe(true);
    for (const p of allProjects.filter((x) => x.status === 'draft')) expect(resolveRef(p.id)).toBeNull();
  });
});
