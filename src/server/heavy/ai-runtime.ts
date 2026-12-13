/* Charge le moteur d'IA locale (transformers.js + onnxruntime) pour la route qui importe ce fichier. */
import * as transformers from "@huggingface/transformers";
import { heavy } from "./registry";

heavy.transformers = transformers;
