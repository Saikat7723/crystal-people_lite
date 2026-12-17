import * as cloud from "./supabase.js";
import * as demo from "./local.js";
export const connected = cloud.connected;
export const reviews = connected ? cloud : demo;
