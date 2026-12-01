"""
MONARCH · Datos de la mariposa monarca en un menú con match/case.

Cómo se usa:  python3 monarca.py
  - Escribe el número de un tema (por ejemplo 1 = Las alas) y Enter.
  - Luego el número de lo que quieres saber de ese tema.
  - 0 regresa al menú anterior; en el menú principal, 0 sale.

Pide Python 3.10 o más nuevo (por el match/case).

Los datos son básicos y salen de la investigación de MONARCH (vr/monarca/CIENCIA.md en el repo de
Grupo Mazi): Monarch Joint Venture, el Servicio Forestal y el Servicio de Pesca y Vida Silvestre de
Estados Unidos (USFS, USFWS), la Comisión para la Cooperación Ambiental (CCA) y la CONAFOR.
"""

# ---------------------------------------------------------------------------------------------------
# LOS TEMAS: cada uno trae su lista de preguntas con su respuesta.
# ---------------------------------------------------------------------------------------------------
TEMAS = {
    1: ("Las alas", [
        ("¿Cuántas alas tiene?",
         "Cuatro: dos alas delanteras (más grandes) y dos traseras. Se mueven juntas al volar."),
        ("¿De qué están hechas?",
         "De una membrana muy delgada, sostenida por venas, y cubierta de miles de escamas diminutas "
         "acomodadas como tejas. Las escamas son las que le dan el color. Por eso al tocarlas se quedan "
         "como polvito en los dedos y el ala se daña."),
        ("¿Cuánto miden?",
         "Con las alas abiertas mide más o menos de 9 a 10 cm de punta a punta."),
        ("¿Por qué son naranjas con negro?",
         "Es un aviso para los depredadores: «no me comas, sé mal». Al color de advertencia se le llama "
         "coloración aposemática. Las orillas negras llevan puntos blancos."),
        ("¿Cómo salen las alas de la crisálida?",
         "Salen arrugadas y mojadas. La mariposa se queda colgada, bombea líquido a las venas para "
         "estirarlas y pasa varias horas secándose antes de poder volar."),
    ]),
    2: ("La cabeza: ojos, antenas y boca", [
        ("¿Cómo son sus ojos?",
         "Son ojos compuestos: cada uno está formado por miles de lentecitos. Ven colores, incluido el "
         "ultravioleta, que nosotros no vemos."),
        ("¿Para qué sirven las antenas?",
         "Para oler y para orientarse. Las antenas tienen un reloj interno que le ayuda a usar el Sol "
         "como brújula durante la migración."),
        ("¿Cómo come?",
         "Con la probóscide, un tubo largo como popote que trae enrollado bajo la cabeza. Lo estira "
         "para chupar el néctar de las flores y lo vuelve a enrollar."),
        ("¿Puede masticar?",
         "La adulta no: sólo bebe líquidos (néctar y agua). La oruga sí mastica, con mandíbulas fuertes "
         "para comer hojas."),
    ]),
    3: ("El cuerpo y las patas", [
        ("¿En cuántas partes se divide su cuerpo?",
         "En tres, como todos los insectos: cabeza, tórax (donde van las alas y las patas) y abdomen."),
        ("¿Cuántas patas tiene?",
         "Seis, como todo insecto. Pero las dos de adelante son muy cortas y las trae dobladas contra el "
         "cuerpo, así que parece que camina con cuatro."),
        ("¿Para qué sirven sus patas, además de pararse?",
         "En las patas tiene sensores para «probar» las hojas: así la hembra reconoce el algodoncillo "
         "antes de poner un huevo."),
        ("¿Cuánto pesa?",
         "Muy poco: alrededor de medio gramo, menos que un clip."),
    ]),
    4: ("Colores y veneno", [
        ("¿Es venenosa?",
         "Sí, para quien se la coma. Desde oruga come algodoncillo, que tiene unas sustancias amargas "
         "llamadas cardenólidos. Las guarda en su cuerpo y la vuelven tóxica y de mal sabor."),
        ("¿A quién le hace daño?",
         "A los pájaros y otros animales que la comen: les da asco y vómito, y aprenden a no volver a "
         "comer mariposas de esos colores. Tocarla no le hace daño a una persona."),
        ("¿Ningún animal se la come?",
         "Casi ninguno, pero hay excepciones: en los santuarios de México unos pájaros (calandrias y "
         "picogruesos) y un ratón del bosque aprendieron a comérselas."),
        ("¿Hay otras mariposas que se le parecen?",
         "Sí. La virrey se parece mucho y así se protege también. Se distingue por una raya negra que "
         "cruza las alas traseras."),
    ]),
    5: ("Su ciclo de vida", [
        ("¿Cuáles son sus etapas?",
         "Cuatro: huevo, oruga, crisálida y mariposa adulta. A ese cambio total se le llama metamorfosis "
         "completa."),
        ("¿Cuánto dura el huevo?",
         "De 3 a 5 días. Mide como 1 mm, es color crema y tiene rayitas. La oruguita, al salir, se come "
         "su propio cascarón."),
        ("¿Cuánto dura la oruga?",
         "De 9 a 14 días en verano. Pasa por 5 etapas (estadios) y cambia de piel cada vez que crece. "
         "Llega a aumentar unas 2,000 veces su peso."),
        ("¿Cuánto dura la crisálida?",
         "De 8 a 15 días. Es verde turquesa con puntitos dorados y mide unos 3 cm. El último día ya se "
         "ven a través de ella los colores de las alas."),
        ("¿Cuánto tarda de huevo a mariposa?",
         "En verano, unas cuatro semanas. Con frío tarda más: hasta 40 o 50 días."),
        ("¿Cuánto vive una mariposa adulta?",
         "Depende: las de verano viven de 2 a 5 semanas. Las que migran a México viven de 6 a 9 meses."),
    ]),
    6: ("Qué come", [
        ("¿Qué come la oruga?",
         "Sólo hojas de algodoncillo (asclepia). Si no hay algodoncillo, no hay monarcas."),
        ("¿Qué come la mariposa adulta?",
         "Néctar de muchas flores distintas, y agua. Durante la migración en otoño busca flores como "
         "vara de oro, aster y girasol."),
        ("¿Por qué la hembra busca algodoncillo?",
         "Porque es lo único que va a poder comer su oruga. Pone un huevo a la vez, casi siempre debajo "
         "de una hoja cerca de la punta de la planta."),
        ("¿Cuántos huevos pone?",
         "Entre 300 y 500 a lo largo de su vida (de 2 a 5 semanas), uno por uno y repartidos en muchas "
         "plantas."),
    ]),
    7: ("Machos y hembras", [
        ("¿Cómo se distingue un macho?",
         "El macho tiene en cada ala trasera un puntito negro sobre una de las venas, y sus venas son "
         "más delgadas."),
        ("¿Y una hembra?",
         "La hembra no tiene esos puntitos y sus venas negras son más gruesas, así que se ve más oscura."),
        ("¿A qué edad se reproducen?",
         "Las de verano se aparean a los 3 a 8 días de haber salido de la crisálida."),
        ("¿Las que migran se reproducen en el camino?",
         "No. Las que bajan a México van en una pausa del desarrollo llamada diapausa reproductiva: no "
         "se aparean hasta que empieza la primavera."),
    ]),
    8: ("La migración", [
        ("¿A dónde viajan?",
         "Las del este de Canadá y Estados Unidos bajan cada otoño a los bosques de oyamel de Michoacán "
         "y el Estado de México."),
        ("¿Qué tan lejos vuelan?",
         "Más de 3,000 km, y algunas hasta unos 4,800 km. Avanzan de 80 a 160 km por día cuando el clima "
         "ayuda."),
        ("¿Cuándo llegan a México?",
         "A finales de octubre, cerca del Día de Muertos (2 de noviembre). Se quedan hasta finales de "
         "marzo."),
        ("¿Cómo saben a dónde ir si nunca han ido?",
         "Nacen sabiendo. Usan el Sol como brújula, corregido con el reloj de sus antenas, y también "
         "sienten el campo magnético de la Tierra."),
        ("¿La misma mariposa regresa a Canadá?",
         "No del todo. La que bajó a México empieza el regreso en primavera: vuela al sur de Estados "
         "Unidos, pone huevos y muere. Sus hijas, nietas y bisnietas terminan el viaje en 2 o 3 "
         "generaciones."),
        ("¿Cómo aguantan un viaje tan largo?",
         "Planean aprovechando las corrientes de aire caliente para gastar poca energía, y en el camino "
         "toman néctar para juntar grasa, que es su gasolina para todo el invierno."),
    ]),
    9: ("El santuario en México", [
        ("¿Dónde está?",
         "En la Reserva de la Biosfera Mariposa Monarca, entre Michoacán y el Estado de México. Ocupa "
         "56,259 hectáreas y es Patrimonio Mundial de la UNESCO desde 2008."),
        ("¿Por qué ahí?",
         "Por los bosques de oyamel en las montañas, entre 2,400 y 3,600 m de altura. Ahí hace frío "
         "pero no tanto (de 0 a 15 °C): sirve de «refrigerador» para que gasten poca energía."),
        ("¿Qué hacen durante el invierno?",
         "Se juntan en racimos enormes colgados de los árboles, casi quietas por el frío. No duermen: "
         "están en diapausa. En los días tibios bajan a tomar agua."),
        ("¿Cuántas llegaron la última temporada?",
         "En la temporada 2025-2026 las colonias ocuparon 2.93 hectáreas, 64 % más que el año anterior. "
         "El récord fue de 18.19 hectáreas (1996-1997) y el mínimo 0.67 (2013-2014)."),
    ]),
    10: ("Amenazas y cómo ayudar", [
        ("¿Qué les hace daño?",
         "Que se corte el bosque de oyamel (tala), que se acabe el algodoncillo por los herbicidas y los "
         "campos de cultivo, los incendios, las sequías y el cambio de clima."),
        ("¿Cuánto bosque se perdió hace poco?",
         "Entre febrero de 2024 y febrero de 2025 se dañaron 2.55 hectáreas del corazón de la reserva: "
         "1.85 por tala ilegal, 0.58 por incendios y 0.11 por sequía."),
        ("¿Están en peligro?",
         "Su población ha bajado mucho. En 2024 Estados Unidos propuso protegerla como especie "
         "amenazada."),
        ("¿Qué puedo hacer yo?",
         "Sembrar algodoncillo y flores con néctar de la región, no usar insecticidas en el jardín, y si "
         "visitas el santuario, no salirte de los caminos ni tocar las mariposas."),
    ]),
}


# ---------------------------------------------------------------------------------------------------
# EL MENÚ
# ---------------------------------------------------------------------------------------------------
def leer_numero(mensaje):
    """Pide un número; si no escriben uno, regresa None (y no truena)."""
    try:
        texto = input(mensaje).strip()
    except EOFError:          # si se acaba lo que se escribe (Ctrl+D), se sale limpio
        return 0
    if texto.isdigit():
        return int(texto)
    return None


def linea():
    print("-" * 60)


def menu_tema(numero):
    """El submenú de un tema: las preguntas de ese tema con match/case."""
    nombre, preguntas = TEMAS[numero]
    while True:
        linea()
        print(f"{numero}. {nombre.upper()}")
        for i, (pregunta, _) in enumerate(preguntas, start=1):
            print(f"   {i}) {pregunta}")
        print("   0) Regresar")
        opcion = leer_numero("¿Qué quieres saber? ")

        match opcion:
            case 0:
                return
            case int() if 1 <= opcion <= len(preguntas):
                pregunta, respuesta = preguntas[opcion - 1]
                linea()
                print(pregunta)
                print(respuesta)
                input("\n(Enter para seguir) ")
            case _:
                print("Esa opción no existe. Escribe uno de los números de la lista.")


def menu_principal():
    print("=" * 60)
    print("MONARCH · Datos de la mariposa monarca")
    print("=" * 60)
    while True:
        linea()
        for numero, (nombre, _) in TEMAS.items():
            print(f"{numero:>2}. {nombre}")
        print(" 0. Salir")
        opcion = leer_numero("Elige un tema: ")

        match opcion:
            case 0:
                print("¡Gracias por visitar a la monarca!")
                return
            case 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10:
                menu_tema(opcion)
            case _:
                print("Esa opción no existe. Escribe un número del 0 al 10.")


if __name__ == "__main__":
    menu_principal()
