// Tout le son est fabriqué ici, rien n'est téléchargé. Coupé par défaut.
// Un piano feutré, lent, avec des silences : jamais de note tenue en continu, rien d'aigu.
const VOLUME = .5, TEMPS = 1.15
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12)
// Fa, Do/Mi, Ré mineur, Si bémol : trois notes graves égrenées par accord
const ACCORDS = [[41, 53, 57], [40, 52, 55], [38, 50, 53], [46, 53, 57]]
// La mélodie reste dans cinq notes qui vont toujours ensemble ; 0 = silence
const PHRASES = [[69, 0, 72, 0, 67, 0, 0, 0], [67, 0, 64, 0, 0, 0, 60, 0], [65, 0, 69, 0, 67, 0, 0, 0], [65, 0, 0, 62, 0, 0, 0, 0], [72, 0, 69, 0, 0, 0, 67, 0], [0, 0, 67, 0, 64, 0, 0, 0], [0, 0, 69, 0, 65, 0, 62, 0], [60, 0, 0, 0, 0, 0, 0, 0]]
const GAMME = [53, 55, 57, 60, 62, 65, 67, 69, 72, 74]

export class Son {
  ctx?: BaseAudioContext; actif = false
  private maitre!: GainNode; private entree!: GainNode; private bruit!: AudioBuffer; private horloge = 0; private prochain = 0; private pas = 0; private dernier = 0

  preparer(c: BaseAudioContext = new AudioContext()) {
    this.ctx = c; this.maitre = c.createGain(); this.maitre.gain.value = 0; const doux = c.createBiquadFilter(); doux.type = 'lowpass'; doux.frequency.value = 1500; doux.Q.value = .4; doux.connect(this.maitre).connect(c.destination)
    this.entree = c.createGain(); this.entree.connect(doux)
    // une petite pièce : l'écho s'éteint et s'assombrit en trois secondes
    const n = Math.round(c.sampleRate * 3), ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += (Math.random() * 2 - 1 - y) * (.35 - .28 * t); d[i] = y * (1 - t) ** 3.2 * Math.min(1, i / 900) } }
    const piece = c.createConvolver(), g = c.createGain(); piece.buffer = ir; g.gain.value = .5; this.entree.connect(piece).connect(g).connect(doux)
    this.bruit = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.bruit.getChannelData(0); let y = 0; for (let i = 0; i < d.length; i++) d[i] = (y += (Math.random() * 2 - 1 - y) * .12) * 2
  }
  basculer() {
    if (!this.ctx) this.preparer(); const c = this.ctx as AudioContext; this.actif = !this.actif; void c.resume(); this.maitre.gain.setTargetAtTime(this.actif ? VOLUME : 0, c.currentTime, this.actif ? 1.2 : .12); clearInterval(this.horloge)
    if (this.actif) { this.prochain = Math.max(this.prochain, c.currentTime + .3); this.horloge = window.setInterval(() => { if (document.hidden) return; if (this.prochain < c.currentTime) this.prochain = c.currentTime + .3; this.ecrire(c.currentTime + 1.5) }, 400) }
    return this.actif
  }
  /** Écrit la musique jusqu'à l'instant donné */
  ecrire(fin: number) {
    while (this.prochain < fin) {
      const mesure = Math.floor(this.pas / 8), k = this.pas % 8, t = this.prochain + Math.random() * .03, a = ACCORDS[mesure % 4], calme = mesure % 12 > 9
      if (k % 2 === 0 && k < 6 && !(calme && k)) this.touche(hz(a[k / 2]), t, k ? .07 : .10, 4.2)
      const m = PHRASES[mesure % 8][k]; if (m && !calme) this.touche(hz(m), t + .02, .075 + Math.random() * .02, 3.4)
      this.prochain += TEMPS / 2 * (1 + (Math.random() - .5) * .04); this.pas++
    }
  }
  // Une touche de piano étouffée : attaque ronde, puis elle s'éteint d'elle-même
  private touche(f: number, t: number, g: number, l: number) {
    const c = this.ctx!; for (const [h, p, d] of [[1, 1, 1], [2, .16, .5], [3, .04, .28]]) { const o = c.createOscillator(), v = c.createGain(); o.frequency.value = f * h; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g * p, t + .028); v.gain.setTargetAtTime(0, t + .03, l * d / 5); o.connect(v).connect(this.entree); o.start(t); o.stop(t + l * d * 1.4 + .1) }
  }
  private souffle(f: number, g: number, l: number) { const c = this.ctx!, t = c.currentTime, s = c.createBufferSource(), k = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.bruit; k.type = 'lowpass'; k.frequency.value = f; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + l * .35); v.gain.linearRampToValueAtTime(0, t + l); s.connect(k).connect(v).connect(this.entree); s.start(t, Math.random() * .3); s.stop(t + l + .05) }
  /** Un geste joue une note de la même gamme que la musique, dans le médium, et pas en rafale */
  note(f: number, g = .1, _l = 0) {
    if (!this.actif) return; const c = this.ctx!; if (c.currentTime - this.dernier < .13) return; this.dernier = c.currentTime
    let m = 69 + 12 * Math.log2(f / 440); while (m > 74) m -= 12; while (m < 53) m += 12; m = GAMME.reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a); this.touche(hz(m), c.currentTime, Math.min(.05, g * .5), 1.8)
  }
  pression() { if (this.actif) this.souffle(500, .10, .12) }
  cuir() { if (this.actif) this.souffle(380, .09, .9) }
  carte() { if (this.actif) this.souffle(700, .05, .45) }
}
