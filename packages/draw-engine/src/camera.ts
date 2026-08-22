export type Camera = {
	scrollX: number;
	scrollY: number;
	zoom: number;
};

export const defaultCamera: Camera = {
	scrollX: 0,
	scrollY: 0,
	zoom: 1,
};

export function viewportToScene(x: number, y: number, camera: Camera) {
	return {
		x: x / camera.zoom + camera.scrollX,
		y: y / camera.zoom + camera.scrollY,
	};
}

export function sceneToViewport(x: number, y: number, camera: Camera) {
	return {
		x: (x - camera.scrollX) * camera.zoom,
		y: (y - camera.scrollY) * camera.zoom,
	};
}
