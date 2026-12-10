// Oído de MAZI: escucha «Matzi» con el reconocedor que ya trae Windows (System.Speech, sin internet).
// Avisa por su salida: LISTO, SIN, OIDO. Uso: mazi-oido.exe [preciso|ligero]
//   preciso (de fábrica): carga además el dictado; oye mejor y entiende «oye maxi…» dicho de corrido. ~6 % de CPU.
//   ligero: sólo la palabra; casi no gasta (~0.5 % de CPU) pero oye menos.
// Corre como programa chiquito (~33 MB) en vez de un PowerShell (~90 MB).
using System;
using System.Linq;
using System.Collections.Generic;
using System.Text.RegularExpressions;
using System.Speech.Recognition;

class Oido {
    static readonly Regex Dictado = new Regex(@"^\s*(oye|ey|hey|oiga)[,\s]+(ma[tcsxz]{1,3}h?i|mazzi|marci|mati)\b", RegexOptions.IgnoreCase);
    static void Decir(string s) { Console.WriteLine(s); Console.Out.Flush(); }
    static void Main(string[] args) {
        bool ligero = args.Length > 0 && args[0] == "ligero";
        bool depurar = Environment.GetEnvironmentVariable("OIDO_DEBUG") == "1";
        var r = SpeechRecognitionEngine.InstalledRecognizers().FirstOrDefault(x => x.Culture.Name.StartsWith("es-"));
        if (r == null) { Decir("SIN"); return; }
        using (var e = new SpeechRecognitionEngine(r)) {
            var nombres = new[] { "Matzi", "Mazi", "Masi", "Massi", "Matsi", "Maxi", "Maci", "Mati", "Marci", "Mashi" };
            var frases = new List<string>();
            foreach (var n in nombres) { frases.Add(n); foreach (var o in new[] { "Oye", "Ey", "Hey", "Oiga", "Oye tú" }) frases.Add(o + " " + n); }
            var gb = new GrammarBuilder(new Choices(frases.ToArray())) { Culture = r.Culture };
            e.LoadGrammar(new Grammar(gb) { Name = "matzi" });
            if (!ligero) { try { e.LoadGrammar(new DictationGrammar()); } catch { } }
            e.SetInputToDefaultAudioDevice();
            Decir("LISTO");
            while (true) {
                var res = e.Recognize(TimeSpan.FromSeconds(20));
                if (res == null) continue;
                if (depurar) Decir("# " + res.Grammar.Name + " " + res.Confidence + " " + res.Text);
                if (res.Grammar.Name == "matzi" && res.Confidence >= 0.45) { Decir("OIDO"); continue; }
                if (Dictado.IsMatch(res.Text)) Decir("OIDO");
            }
        }
    }
}
