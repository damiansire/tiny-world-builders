/* Who goes next: always the one that costs less, without looking at all of them each time. */
export class Cola {
  private readonly costos: number[] = [];
  private readonly celdas: number[] = [];

  get vacia(): boolean {
    return !this.celdas.length;
  }
  poner(costo: number, celda: number): void {
    let i = this.celdas.length;
    // Up, while its parent costs more.
    for (; i > 0;) {
      const p = (i - 1) >> 1;
      if (this.costos[p] <= costo) break;
      this.poneEn(i, this.costos[p], this.celdas[p]);
      i = p;
    }
    this.poneEn(i, costo, celda);
  }
  sacar(): readonly [costo: number, celda: number] {
    const { costos, celdas } = this,
      primera = [costos[0], celdas[0]] as const,
      costo = costos.pop()!,
      celda = celdas.pop()!,
      n = celdas.length;
    if (!n) return primera;
    let i = 0;
    for (;;) {
      let hijo = 2 * i + 1;
      if (hijo >= n) break;
      if (hijo + 1 < n && costos[hijo + 1] < costos[hijo]) hijo++;
      if (costos[hijo] >= costo) break;
      this.poneEn(i, costos[hijo], celdas[hijo]);
      i = hijo;
    }
    this.poneEn(i, costo, celda);
    return primera;
  }
  private poneEn(i: number, costo: number, celda: number): void {
    this.costos[i] = costo;
    this.celdas[i] = celda;
  }
}
