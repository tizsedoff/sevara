// Datos iniciales: se usan hasta que se guarda algo desde el panel.
export default {
  "categories": [
    {
      "id": "tecnologia",
      "name": "Tecnología",
      "subs": [
        "Audio",
        "Relojes inteligentes"
      ]
    },
    {
      "id": "hogar",
      "name": "Hogar",
      "subs": [
        "Iluminación",
        "Cocina"
      ]
    },
    {
      "id": "moda",
      "name": "Moda y viaje",
      "subs": [
        "Equipaje",
        "Accesorios"
      ]
    },
    {
      "id": "belleza",
      "name": "Belleza",
      "subs": [
        "Cabello",
        "Rostro"
      ]
    },
    {
      "id": "deportes",
      "name": "Deportes",
      "subs": [
        "Hidratación",
        "Entrenamiento"
      ]
    },
    {
      "id": "herramientas",
      "name": "Herramientas",
      "subs": [
        "Taller",
        "Medición"
      ]
    }
  ],
  "products": [
    {
      "id": "auriculares",
      "sku": "SV-TEC-101",
      "name": "Auriculares inalámbricos con cancelación de ruido",
      "category": "tecnologia",
      "sub": "Audio",
      "price": 89,
      "oldPrice": 109,
      "cost": 41,
      "stock": 24,
      "description": "Almohadillas de espuma con memoria, vincha regulable y cancelación activa para viajar o trabajar sin distracciones. Se pliegan y vienen con estuche rígido.",
      "specs": [
        [
          "Batería",
          "30 horas"
        ],
        [
          "Conexión",
          "Bluetooth 5.3 y cable de 3,5 mm"
        ],
        [
          "Parlantes",
          "40 mm"
        ],
        [
          "Peso",
          "254 g"
        ],
        [
          "Incluye",
          "Estuche, cable USB-C y cable de audio"
        ]
      ],
      "colors": [
        {
          "name": "Marfil",
          "hex": "#e9e2d3"
        },
        {
          "name": "Negro",
          "hex": "#141414"
        }
      ],
      "images": [
        "fotos/auriculares-a.webp",
        "fotos/auriculares-b.webp"
      ],
      "model": "modelos/auriculares.glb",
      "featured": true,
      "active": true,
      "createdAt": 1797260400000
    },
    {
      "id": "parlante",
      "sku": "SV-TEC-102",
      "name": "Parlante portátil de tela, resistente al agua",
      "category": "tecnologia",
      "sub": "Audio",
      "price": 64,
      "oldPrice": 0,
      "cost": 28,
      "stock": 31,
      "description": "Sonido en 360 grados con graves firmes. Aguanta lluvia y salpicaduras, y se puede emparejar con otro para armar un estéreo.",
      "specs": [
        [
          "Potencia",
          "20 W"
        ],
        [
          "Batería",
          "14 horas"
        ],
        [
          "Resistencia",
          "IPX6"
        ],
        [
          "Medidas",
          "11 × 11 × 15 cm"
        ]
      ],
      "colors": [
        {
          "name": "Negro",
          "hex": "#141414"
        },
        {
          "name": "Marfil",
          "hex": "#e9e2d3"
        }
      ],
      "images": [
        "fotos/parlante-a.webp",
        "fotos/parlante-b.webp"
      ],
      "model": "modelos/parlante.glb",
      "featured": false,
      "active": true,
      "createdAt": 1796828400000
    },
    {
      "id": "smartwatch",
      "sku": "SV-TEC-103",
      "name": "Reloj inteligente con GPS y pulso",
      "category": "tecnologia",
      "sub": "Relojes inteligentes",
      "price": 72,
      "oldPrice": 0,
      "cost": 33,
      "stock": 18,
      "description": "Pantalla siempre encendida, GPS propio y más de cien modos de entrenamiento. Recibe llamadas y mensajes desde la muñeca.",
      "specs": [
        [
          "Pantalla",
          "AMOLED de 1,9\""
        ],
        [
          "Batería",
          "Hasta 9 días"
        ],
        [
          "Resistencia",
          "5 ATM"
        ],
        [
          "Compatible",
          "iPhone y Android"
        ]
      ],
      "colors": [
        {
          "name": "Negro",
          "hex": "#141414"
        },
        {
          "name": "Dorado",
          "hex": "#c9a13b"
        }
      ],
      "images": [
        "fotos/smartwatch-a.webp",
        "fotos/smartwatch-b.webp"
      ],
      "model": "modelos/smartwatch.glb",
      "featured": true,
      "active": true,
      "createdAt": 1797519600000
    },
    {
      "id": "lampara",
      "sku": "SV-HOG-201",
      "name": "Lámpara de mesa recargable",
      "category": "hogar",
      "sub": "Iluminación",
      "price": 46,
      "oldPrice": 0,
      "cost": 19,
      "stock": 40,
      "description": "Sin cables a la vista: se carga por USB-C y dura toda la semana. Luz cálida regulable con un toque en la columna.",
      "specs": [
        [
          "Luz",
          "2700 K, regulable"
        ],
        [
          "Autonomía",
          "Hasta 48 horas"
        ],
        [
          "Altura",
          "36 cm"
        ],
        [
          "Material",
          "Acero pintado y latón"
        ]
      ],
      "colors": [
        {
          "name": "Negro",
          "hex": "#141414"
        }
      ],
      "images": [
        "fotos/lampara-a.webp",
        "fotos/lampara-b.webp"
      ],
      "model": "modelos/lampara.glb",
      "featured": true,
      "active": true,
      "createdAt": 1797606000000
    },
    {
      "id": "pava",
      "sku": "SV-HOG-202",
      "name": "Pava eléctrica pico de cisne con control de temperatura",
      "category": "hogar",
      "sub": "Cocina",
      "price": 78,
      "oldPrice": 0,
      "cost": 37,
      "stock": 12,
      "description": "Elegís los grados y los mantiene durante una hora. El pico fino da un chorro parejo para el mate, el té o el café filtrado.",
      "specs": [
        [
          "Capacidad",
          "0,9 litros"
        ],
        [
          "Temperatura",
          "40 a 100 °C"
        ],
        [
          "Potencia",
          "1200 W, 220 V"
        ],
        [
          "Material",
          "Acero inoxidable y madera"
        ]
      ],
      "colors": [
        {
          "name": "Negro",
          "hex": "#141414"
        }
      ],
      "images": [
        "fotos/pava-a.webp",
        "fotos/pava-b.webp"
      ],
      "model": "modelos/pava.glb",
      "featured": true,
      "active": true,
      "createdAt": 1797001200000
    },
    {
      "id": "frascos",
      "sku": "SV-HOG-203",
      "name": "Juego de tres frascos herméticos con tapa de bambú",
      "category": "hogar",
      "sub": "Cocina",
      "price": 29,
      "oldPrice": 36,
      "cost": 11,
      "stock": 65,
      "description": "Vidrio borosilicato con sello de silicona. Tres medidas para café, arroz y legumbres, todas aptas para lavavajillas.",
      "specs": [
        [
          "Capacidades",
          "500, 900 y 1400 ml"
        ],
        [
          "Material",
          "Vidrio borosilicato y bambú"
        ],
        [
          "Cierre",
          "Hermético, sello de silicona"
        ]
      ],
      "colors": [],
      "images": [
        "fotos/frascos-a.webp",
        "fotos/frascos-b.webp"
      ],
      "model": "modelos/frascos.glb",
      "featured": false,
      "active": true,
      "createdAt": 1795186800000
    },
    {
      "id": "valija",
      "sku": "SV-MOD-301",
      "name": "Valija de cabina de aluminio, 20 pulgadas",
      "category": "moda",
      "sub": "Equipaje",
      "price": 148,
      "oldPrice": 179,
      "cost": 72,
      "stock": 9,
      "description": "Cuerpo acanalado con esquineros reforzados, cuatro ruedas dobles y cierre con combinación. Entra en la cabina de la mayoría de las aerolíneas.",
      "specs": [
        [
          "Medidas",
          "55 × 40 × 20 cm"
        ],
        [
          "Capacidad",
          "36 litros"
        ],
        [
          "Peso",
          "3,9 kg"
        ],
        [
          "Cierre",
          "Combinación TSA"
        ]
      ],
      "colors": [
        {
          "name": "Champagne",
          "hex": "#c8ac74"
        },
        {
          "name": "Negro",
          "hex": "#141414"
        }
      ],
      "images": [
        "fotos/valija-a.webp",
        "fotos/valija-b.webp"
      ],
      "model": "modelos/valija.glb",
      "featured": true,
      "active": true,
      "createdAt": 1797433200000
    },
    {
      "id": "lentes",
      "sku": "SV-MOD-302",
      "name": "Anteojos de sol polarizados de acetato",
      "category": "moda",
      "sub": "Accesorios",
      "price": 38,
      "oldPrice": 0,
      "cost": 13,
      "stock": 54,
      "description": "Marco de acetato pulido a mano con puente metálico. Las lentes polarizadas cortan el reflejo del agua y de la ruta.",
      "specs": [
        [
          "Protección",
          "UV400"
        ],
        [
          "Lentes",
          "Polarizadas, categoría 3"
        ],
        [
          "Medida",
          "52-20-145"
        ],
        [
          "Incluye",
          "Estuche y paño"
        ]
      ],
      "colors": [
        {
          "name": "Carey",
          "hex": "#5e2b10"
        },
        {
          "name": "Negro",
          "hex": "#141414"
        }
      ],
      "images": [
        "fotos/lentes-a.webp",
        "fotos/lentes-b.webp"
      ],
      "model": "modelos/lentes.glb",
      "featured": false,
      "active": true,
      "createdAt": 1796396400000
    },
    {
      "id": "reloj",
      "sku": "SV-MOD-303",
      "name": "Reloj clásico con malla de cuero",
      "category": "moda",
      "sub": "Accesorios",
      "price": 84,
      "oldPrice": 0,
      "cost": 36,
      "stock": 15,
      "description": "Caja delgada con acabado dorado, esfera negra y malla de cuero intercambiable. Movimiento de cuarzo japonés.",
      "specs": [
        [
          "Caja",
          "40 mm, acero"
        ],
        [
          "Vidrio",
          "Zafiro"
        ],
        [
          "Resistencia",
          "3 ATM"
        ],
        [
          "Malla",
          "Cuero, 20 mm"
        ]
      ],
      "colors": [
        {
          "name": "Dorado",
          "hex": "#c9a13b"
        }
      ],
      "images": [
        "fotos/reloj-a.webp",
        "fotos/reloj-b.webp"
      ],
      "model": "modelos/reloj.glb",
      "featured": true,
      "active": true,
      "createdAt": 1796223600000
    },
    {
      "id": "secador",
      "sku": "SV-BEL-401",
      "name": "Secador de pelo iónico con base",
      "category": "belleza",
      "sub": "Cabello",
      "price": 96,
      "oldPrice": 0,
      "cost": 44,
      "stock": 20,
      "description": "Motor de alta velocidad que seca en la mitad del tiempo sin quemar el pelo. Se apoya en su base y el pico es magnético.",
      "specs": [
        [
          "Motor",
          "110.000 rpm"
        ],
        [
          "Potencia",
          "1600 W, 220 V"
        ],
        [
          "Temperaturas",
          "4"
        ],
        [
          "Peso",
          "410 g"
        ]
      ],
      "colors": [
        {
          "name": "Marfil",
          "hex": "#e9e2d3"
        }
      ],
      "images": [
        "fotos/secador-a.webp",
        "fotos/secador-b.webp"
      ],
      "model": "modelos/secador.glb",
      "featured": true,
      "active": true,
      "createdAt": 1797174000000
    },
    {
      "id": "jade",
      "sku": "SV-BEL-402",
      "name": "Rodillo facial y gua sha de jade",
      "category": "belleza",
      "sub": "Rostro",
      "price": 24,
      "oldPrice": 32,
      "cost": 8,
      "stock": 72,
      "description": "Piedra natural pulida con herrajes dorados. El rodillo tiene dos cabezales y el gua sha sigue la línea de la mandíbula.",
      "specs": [
        [
          "Material",
          "Jade y aleación de zinc"
        ],
        [
          "Cabezales",
          "2"
        ],
        [
          "Incluye",
          "Estuche rígido"
        ]
      ],
      "colors": [
        {
          "name": "Jade",
          "hex": "#6aa583"
        }
      ],
      "images": [
        "fotos/jade-a.webp",
        "fotos/jade-b.webp"
      ],
      "model": "modelos/jade.glb",
      "featured": false,
      "active": true,
      "createdAt": 1795705200000
    },
    {
      "id": "espejo",
      "sku": "SV-BEL-403",
      "name": "Espejo con luz regulable",
      "category": "belleza",
      "sub": "Rostro",
      "price": 42,
      "oldPrice": 0,
      "cost": 17,
      "stock": 0,
      "description": "Aro de luz pareja con tres tonos, desde cálida hasta luz de día. La base guarda anillos y aros.",
      "specs": [
        [
          "Diámetro",
          "20 cm"
        ],
        [
          "Luz",
          "3 tonos, regulable"
        ],
        [
          "Carga",
          "USB-C"
        ],
        [
          "Aumento",
          "1×"
        ]
      ],
      "colors": [
        {
          "name": "Marfil",
          "hex": "#e9e2d3"
        }
      ],
      "images": [
        "fotos/espejo-a.webp",
        "fotos/espejo-b.webp"
      ],
      "model": "modelos/espejo.glb",
      "featured": false,
      "active": true,
      "createdAt": 1795014000000
    },
    {
      "id": "botella",
      "sku": "SV-DEP-501",
      "name": "Botella térmica de acero, 750 ml",
      "category": "deportes",
      "sub": "Hidratación",
      "price": 27,
      "oldPrice": 0,
      "cost": 9,
      "stock": 88,
      "description": "Doble pared al vacío: mantiene el frío un día entero y el calor medio día. La tapa tiene manija y no gotea.",
      "specs": [
        [
          "Capacidad",
          "750 ml"
        ],
        [
          "Frío",
          "24 horas"
        ],
        [
          "Calor",
          "12 horas"
        ],
        [
          "Material",
          "Acero inoxidable 18/8"
        ]
      ],
      "colors": [
        {
          "name": "Negro",
          "hex": "#141414"
        },
        {
          "name": "Marfil",
          "hex": "#e9e2d3"
        },
        {
          "name": "Dorado",
          "hex": "#c9a13b"
        }
      ],
      "images": [
        "fotos/botella-a.webp",
        "fotos/botella-b.webp"
      ],
      "model": "modelos/botella.glb",
      "featured": true,
      "active": true,
      "createdAt": 1797346800000
    },
    {
      "id": "mancuernas",
      "sku": "SV-DEP-502",
      "name": "Par de mancuernas hexagonales de 10 kg",
      "category": "deportes",
      "sub": "Entrenamiento",
      "price": 69,
      "oldPrice": 0,
      "cost": 34,
      "stock": 14,
      "description": "Cabezales de caucho que no marcan el piso y mango cromado con agarre moleteado. No ruedan.",
      "specs": [
        [
          "Peso",
          "2 × 10 kg"
        ],
        [
          "Mango",
          "Acero cromado, 33 mm"
        ],
        [
          "Cabezal",
          "Caucho"
        ]
      ],
      "colors": [],
      "images": [
        "fotos/mancuernas-a.webp",
        "fotos/mancuernas-b.webp"
      ],
      "model": "modelos/mancuernas.glb",
      "featured": false,
      "active": true,
      "createdAt": 1795532400000
    },
    {
      "id": "masajeadora",
      "sku": "SV-DEP-503",
      "name": "Pistola de masaje muscular",
      "category": "deportes",
      "sub": "Entrenamiento",
      "price": 74,
      "oldPrice": 89,
      "cost": 31,
      "stock": 26,
      "description": "Seis velocidades y cuatro cabezales para antes y después de entrenar. Hace poco ruido y entra en la mochila.",
      "specs": [
        [
          "Velocidades",
          "6, hasta 3200 rpm"
        ],
        [
          "Batería",
          "6 horas"
        ],
        [
          "Ruido",
          "45 dB"
        ],
        [
          "Peso",
          "680 g"
        ]
      ],
      "colors": [
        {
          "name": "Negro",
          "hex": "#141414"
        }
      ],
      "images": [
        "fotos/masajeadora-a.webp",
        "fotos/masajeadora-b.webp"
      ],
      "model": "modelos/masajeadora.glb",
      "featured": false,
      "active": true,
      "createdAt": 1796655600000
    },
    {
      "id": "taladro",
      "sku": "SV-HER-601",
      "name": "Taladro atornillador inalámbrico de 20 V",
      "category": "herramientas",
      "sub": "Taller",
      "price": 92,
      "oldPrice": 0,
      "cost": 45,
      "stock": 16,
      "description": "Motor sin escobillas, mandril metálico y dos velocidades. Viene con dos baterías, cargador y maletín.",
      "specs": [
        [
          "Batería",
          "2 × 2 Ah, 20 V"
        ],
        [
          "Torque",
          "60 Nm"
        ],
        [
          "Mandril",
          "13 mm, sin llave"
        ],
        [
          "Incluye",
          "Maletín y 30 puntas"
        ]
      ],
      "colors": [
        {
          "name": "Negro",
          "hex": "#141414"
        }
      ],
      "images": [
        "fotos/taladro-a.webp",
        "fotos/taladro-b.webp"
      ],
      "model": "modelos/taladro.glb",
      "featured": true,
      "active": true,
      "createdAt": 1797087600000
    },
    {
      "id": "linterna",
      "sku": "SV-HER-602",
      "name": "Linterna táctica recargable",
      "category": "herramientas",
      "sub": "Taller",
      "price": 21,
      "oldPrice": 0,
      "cost": 7,
      "stock": 95,
      "description": "Aluminio anodizado con foco regulable. Cinco modos, desde lectura hasta largo alcance.",
      "specs": [
        [
          "Luz",
          "1200 lúmenes"
        ],
        [
          "Alcance",
          "250 metros"
        ],
        [
          "Carga",
          "USB-C"
        ],
        [
          "Resistencia",
          "IP65"
        ]
      ],
      "colors": [
        {
          "name": "Negro",
          "hex": "#141414"
        }
      ],
      "images": [
        "fotos/linterna-a.webp",
        "fotos/linterna-b.webp"
      ],
      "model": "modelos/linterna.glb",
      "featured": false,
      "active": true,
      "createdAt": 1795964400000
    },
    {
      "id": "multimetro",
      "sku": "SV-HER-603",
      "name": "Multímetro digital con puntas de prueba",
      "category": "herramientas",
      "sub": "Medición",
      "price": 33,
      "oldPrice": 0,
      "cost": 14,
      "stock": 4,
      "description": "Mide tensión, corriente, resistencia y temperatura con selección de rango automática. Funda de goma contra golpes.",
      "specs": [
        [
          "Tensión",
          "Hasta 600 V"
        ],
        [
          "Pantalla",
          "6000 cuentas"
        ],
        [
          "Incluye",
          "Puntas y sonda de temperatura"
        ]
      ],
      "colors": [],
      "images": [
        "fotos/multimetro-a.webp",
        "fotos/multimetro-b.webp"
      ],
      "model": "modelos/multimetro.glb",
      "featured": false,
      "active": true,
      "createdAt": 1796137200000
    }
  ],
  "settings": {
    "storeName": "SEVARA",
    "logo": "",
    "whatsapp": "",
    "email": "",
    "instagram": "",
    "notice": "",
    "currency": "USD",
    "heroTitle": "Todo lo que tenemos, en una sola línea",
    "heroText": "Bajá para recorrerla, o tocá un producto.",
    "faq": [
      {
        "q": "¿Cómo hago un pedido?",
        "a": "Sumá los productos a tu pedido, completá tu nombre y tu teléfono y envialo. Te respondemos por WhatsApp para confirmar stock, pago y entrega."
      },
      {
        "q": "¿Tengo que pagar en la web?",
        "a": "No. La web no cobra nada: el pago se acuerda cuando te confirmamos el pedido."
      },
      {
        "q": "¿Hacen envíos?",
        "a": "Sí. El costo y el plazo dependen de tu localidad y del tamaño del pedido, y te los pasamos antes de que pagues."
      },
      {
        "q": "¿Puedo pedir algo que no está en el catálogo?",
        "a": "Sí. Contanos qué buscás en el formulario de esta página y te decimos si lo podemos conseguir y a qué precio."
      }
    ]
  }
};
