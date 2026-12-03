/**
 * Congela as matrizes de uma subárvore estática para evitar recomposição a cada frame.
 * Deve ser chamado após posicionar/rotacionar o grupo e adicioná-lo à cena.
 */
export function freezeStaticSubtree(root) {
    root.updateMatrixWorld(true);
    root.traverse(node => {
        node.matrixAutoUpdate = false;
    });
}

/**
 * Libera recursos de GPU de uma subárvore (geometrias, materiais e texturas exclusivas).
 */
export function disposeSubtree(root, { sharedGeometries = new Set(), sharedMaterials = new Set() } = {}) {
    root.traverse(node => {
        if (node.geometry && !sharedGeometries.has(node.geometry)) {
            node.geometry.dispose();
        }
        if (node.material) {
            const materials = Array.isArray(node.material) ? node.material : [node.material];
            for (const mat of materials) {
                if (sharedMaterials.has(mat)) continue;
                for (const val of Object.values(mat)) {
                    if (val && val.isTexture) {
                        val.dispose();
                    }
                }
                mat.dispose();
            }
        }
        if (typeof node.dispose === 'function') {
            node.dispose();
        }
    });
}
