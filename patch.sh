#!/bin/bash

# This script refactors the data-fetching logic to be endpoint-aware.
# Stage 1: Creates a new endpoint mapping configuration file.
# Stage 2: Enhances ApiService with a generic 'post' method and reverts the 'search' method.
# Stage 3: Updates ModelCrudPage to use the new mapping and logic.

echo "--- Refactoring Data Fetching to be Endpoint-Aware ---"

# --- Stage 1: Create endpoint-map.json ---
echo "[1/3] Creating src/config/endpoint-map.json..."
cat > src/config/endpoint-map.json << 'EOF'
{
  "listEndpoints": {
    "User": "getUsers",
    "UserAttendant": "getAttendants",
    "Company": "getCompany",
    "Ticket": "getTicketList"
  }
}
EOF

# --- Stage 2: Patch ApiService.ts ---
echo "[2/3] Patching src/services/ApiService.ts..."
patch -p1 <<'PATCH'
--- a/src/services/ApiService.ts
+++ b/src/services/ApiService.ts
@@ -62,18 +62,16 @@
     }
   }
 
-  public async search<T extends Record<string, unknown>>(modelName: string, searchCriteria: object): Promise<T[]> {
-    // The backend is inconsistent: some endpoints return a direct array `[...]`, 
-    // while the generic '/search' might wrap it in `{ "results": [...] }`.
-    // This new logic handles both cases gracefully.
-    const response = await this._performRequest<T[] | { results: T[] }>(`/search`, { modelName, searchCriteria });
-
-    // 1. If the response itself is an array, return it directly.
-    if (Array.isArray(response)) { return response; }
-    // 2. If it's an object with a 'results' array, return that.
-    if (response && typeof response === 'object' && Array.isArray((response as any).results)) { return (response as any).results; }
-    // 3. Otherwise, return an empty array as a fallback.
-    return [];
+  // FIX: Reverted search to handle the specific wrapper from the generic '/search' endpoint
+ public async search<T extends Record<string, unknown>>(modelName: string, searchCriteria: object): Promise<T[]> {
+    const response = await this._performRequest<{ results?: T[] }>(`/search`, { modelName, searchCriteria });
+    // This now specifically looks for the 'results' property from the generic search endpoint.
+    return Array.isArray(response.results) ? response.results : [];
   }
 
   public async insert<T>(modelName: string, insData: object): Promise<{ data: T }> {
@@ -82,6 +80,11 @@
   public async update<T>(modelName: string, data: object & { id: string }): Promise<{ data: T }> {
     return this._performRequest<{ data: T }>('/update', { modelName, data, id: data.id });
   }
+
+  // NEW: A generic post method to call specific, named endpoints.
+  public async post<T>(endpoint: string, data: object): Promise<T> {
+    return this._performRequest<T>(`/${endpoint}`, data);
+  }
 }
 
 export default ApiService;

PATCH

# --- Stage 3: Patch ModelCrudPage.tsx ---
echo "[3/3] Patching src/components/ModelCrudPage.tsx..."
patch -p1 <<'PATCH'
--- a/src/components/ModelCrudPage.tsx
+++ b/src/components/ModelCrudPage.tsx
@@ -9,6 +9,8 @@
 import ItemList from './ItemList';
 import { ImportDataModal } from './ImportDataModal';
 import type { SchemaProperty, SchemaModel } from "@/context/SchemaContext";
+// FIX: Import the new endpoint mapping
+import endpointMap from '@/config/endpoint-map.json';
 
 interface ModelCrudPageProps { modelName: string; }
 const formatFieldName = (name: string): string => name.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
@@ -53,8 +55,17 @@
         if (!modelName || !modelSchema) return;
         setIsLoadingList(true); setListError(null);
         try {
-            const response = await apiService.search(modelName, {}) as Record<string, unknown>[];
+            let response: unknown;
+            // FIX: Use the dedicated endpoint if it exists, otherwise fall back to generic search.
+            const listEndpoint = (endpointMap.listEndpoints as Record<string, string>)[modelName];
+            if (listEndpoint) {
+                console.log(`[ModelCrudPage] Using dedicated endpoint '${listEndpoint}' for model '${modelName}'.`);
+                response = await apiService.post(listEndpoint, {});
+            } else {
+                console.warn(`[ModelCrudPage] No dedicated list endpoint found for '${modelName}'. Falling back to generic '/search'.`);
+                response = await apiService.search(modelName, {});
+            }
             setItems(Array.isArray(response) ? response : []);
         } catch (err: unknown) {
             const message = err instanceof Error ? err.message : `Failed to load ${modelLabel} list.`;

PATCH

echo ""
echo "--- Refactor Complete ---"
echo "✅ ApiService is updated."
echo "✅ endpoint-map.json has been created."
echo "✅ ModelCrudPage now uses dedicated endpoints."
echo "The 'UserAttendant' page should now load correctly."
echo ""

