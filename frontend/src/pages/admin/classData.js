// Các service mock trả dữ liệu trực tiếp, backend bọc trong ApiResponse.
export function classData(response) {
  if (response?.success === false) throw new Error(response.message || "Không tải được dữ liệu lớp.");
  return response?.success === true ? response.data : response;
}
