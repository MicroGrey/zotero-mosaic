// Tab IDs, not attachment IDs: two open copies of one PDF are distinct readers.
export class ReaderGroups {
  groups: string[][] = [[], []];
  active = ["", ""];
  vertical = false;
  ratio = 0.5;

  side(id: string) {
    return this.groups.findIndex((g) => g.includes(id));
  }

  start(base: string, incoming: string, first: boolean, vertical: boolean) {
    if (!base || !incoming || base === incoming) return false;
    this.active = first ? [incoming, base] : [base, incoming];
    this.groups = this.active.map((id) => [id]);
    this.vertical = vertical;
    this.ratio = 0.5;
    return true;
  }

  remove(id: string) {
    const side = this.side(id);
    if (side < 0) return;
    const g = this.groups[side];
    const at = g.indexOf(id);
    g.splice(at, 1);
    if (this.active[side] === id)
      this.active[side] = g[Math.min(at, g.length - 1)] || "";
  }

  move(id: string, side: number, before?: string) {
    if (id !== before) {
      this.remove(id);
      const g = this.groups[side];
      const at = before ? g.indexOf(before) : -1;
      g.splice(at < 0 ? g.length : at, 0, id);
    }
    this.active[side] = id;
  }

  swap() {
    this.groups.reverse();
    this.active.reverse();
  }
}
