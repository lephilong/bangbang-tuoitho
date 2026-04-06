import os
import sys
import tkinter as tk
from tkinter import messagebox, filedialog
from PIL import Image, ImageTk

def make_white_transparent(img):
    img = img.convert("RGBA")
    data = img.getdata()
    new_data = []
    for item in data:
        # Nếu là nền trắng, chuyển thành trong suốt (alpha = 0)
        if item[0] > 240 and item[1] > 240 and item[2] > 240:
            new_data.append((255, 255, 255, 0))
        else:
            new_data.append(item)
    img.putdata(new_data)
    return img

class CropperApp:
    def __init__(self, root, img_rgb, body_path, turret_path):
        self.root = root
        self.img_rgb = img_rgb
        self.body_path = body_path
        self.turret_path = turret_path
        self.tk_image = ImageTk.PhotoImage(self.img_rgb)

        self.canvas = tk.Canvas(root, width=self.img_rgb.width, height=self.img_rgb.height, cursor="cross")
        self.canvas.pack(side="top", fill="both", expand=True)
        self.canvas.create_image(0, 0, anchor="nw", image=self.tk_image)

        self.points = []
        self.lines = []
        self.dots = []
        self.temp_line = None

        self.canvas.bind("<Button-1>", self.on_click)
        self.canvas.bind("<Motion>", self.on_mouse_move)
        
        self.root.bind("<Return>", self.cut_and_save)
        self.root.bind("<Control-z>", self.undo)
        self.root.bind("<z>", self.undo)
        self.root.bind("<Z>", self.undo)
        
        box = tk.Frame(root)
        box.pack(fill="x", pady=5)
        tk.Label(box, text="CLICK CHUỘT ĐỂ CHẤM TỪNG ĐIỂM SÁT VIỀN NÒNG SÚNG (như Pen Tool).\n NỐI THÀNH VÒNG KHÉP KÍN RỒI BẤM [ENTER] ĐỂ CẮT!\nBẤM [CTRL + Z] HOẶC PHÍM [Z] ĐỂ LÙI LẠI (UNDO) CÁC NỐT VỪA KẺ SAI!", fg="red", font=("Arial", 9, "bold")).pack()

    def on_click(self, event):
        x, y = event.x, event.y
        self.points.append((x, y))
        
        # Vẽ dấu chấm đỏ
        r = 3
        dot = self.canvas.create_oval(x-r, y-r, x+r, y+r, fill="red")
        self.dots.append(dot)
        
        # Vẽ đường nối với điểm trước đó
        if len(self.points) > 1:
            x_prev, y_prev = self.points[-2]
            line = self.canvas.create_line(x_prev, y_prev, x, y, fill="red", width=2)
            self.lines.append(line)

    def on_mouse_move(self, event):
        if len(self.points) > 0:
            if self.temp_line:
                self.canvas.delete(self.temp_line)
            x_prev, y_prev = self.points[-1]
            self.temp_line = self.canvas.create_line(x_prev, y_prev, event.x, event.y, fill="blue", dash=(4, 4))

    def undo(self, event):
        if len(self.points) > 0:
            self.points.pop() # Xóa tọa độ
            
        if len(self.dots) > 0:
            self.canvas.delete(self.dots.pop()) # Xóa dấu tròn đỏ trên giao diện
            
        if len(self.lines) > 0:
            self.canvas.delete(self.lines.pop()) # Xóa đường gạch nối trước đó
            
        if self.temp_line:
            self.canvas.delete(self.temp_line) # Xóa tia kéo chuột
            self.temp_line = None

    def cut_and_save(self, event):
        if len(self.points) < 3:
            messagebox.showerror("Lỗi", "Sếp phải chấm ít nhất 3 điểm để tạo thành một hình khép kín!")
            return
            
        from PIL import ImageDraw

        # Bounding box của polygon
        xs = [p[0] for p in self.points]
        ys = [p[1] for p in self.points]
        x1, x2 = min(xs), max(xs)
        y1, y2 = min(ys), max(ys)

        # 1. TẠO MASK CẮT POLYGON
        # Mask trắng đen bằng kích thước ảnh
        poly_mask = Image.new('L', self.img_rgb.size, 0)
        ImageDraw.Draw(poly_mask).polygon(self.points, outline=255, fill=255)

        # == XỬ LÝ SÚNG (TURRET) ==
        turret = self.img_rgb.copy().convert("RGBA")
        turret.putalpha(poly_mask) # Chỉ giữ lại phần bên trong Polygon
        turret = make_white_transparent(turret)
        # Crop sát bounding box cho Súng lọt thỏm không bị khoảng trắng thừa
        turret = turret.crop((x1, y1, x2, y2))
        turret.save(self.turret_path, "PNG")

        # == XỬ LÝ THÂN (BODY) BẰNG OPENCV INPAINT (Không còn lỗ rỗng) ==
        try:
            import cv2
            import numpy as np
            
            # Chuyển ảnh và mask sang OpenCV format
            # PIL là RGB, OpenCV là BGR
            cv_img = np.array(self.img_rgb.convert('RGB'))[:, :, ::-1].copy() 
            cv_mask = np.array(poly_mask)
            
            # Thuật toán Inpaint (Vá lỗ) của Telea lấy pixel xung quanh bôi vào trong
            # Radius = 15 để độ hòa trộn pixel rộng hơn
            cv_inpainted = cv2.inpaint(cv_img, cv_mask, 15, cv2.INPAINT_TELEA)
            
            # Đổi ngược về PIL RGB
            body = Image.fromarray(cv_inpainted[:, :, ::-1])
        except ImportError:
            # Fallback nếu lỗi OpenCV
            messagebox.showwarning("Thiếu thư viện", "Chưa cài OpenCV, đành để nền rỗng nha sếp!")
            body = self.img_rgb.copy().convert("RGBA")
            inv_mask = Image.new('L', self.img_rgb.size, 255)
            from PIL import ImageDraw
            ImageDraw.Draw(inv_mask).polygon(self.points, outline=0, fill=0)
            body.putalpha(inv_mask)

        # Làm trong suốt nền trắng dư thừa
        body = make_white_transparent(body)
        body.save(self.body_path, "PNG")

        messagebox.showinfo("Đỉnh Cấp!", f"Đã dùng AI Computer Vision VÁ KÍT LỖ HỎNG!\nThân xe giờ nguyên vẹn không bị rỗng!\n\n1. Súng: {self.turret_path}\n2. Thân (Đã Vá): {self.body_path}")
        self.root.destroy()

if __name__ == "__main__":
    root = tk.Tk()
    root.withdraw()
    file_path = filedialog.askopenfilename(
        title="Chọn ảnh Tank cần tháo tháp pháo", 
        filetypes=[("Image Files", "*.png *.jpg *.jpeg")]
    )
    if not file_path:
        sys.exit()
    
    base_dir = os.path.dirname(file_path)
    base_name, _ = os.path.splitext(os.path.basename(file_path))
    body_path = os.path.join(base_dir, f"{base_name}_body.png")
    turret_path = os.path.join(base_dir, f"{base_name}_turret.png")

    try:
        root.deiconify()
        img = Image.open(file_path)
        root.title(f"Công cụ Pen Tool Tách Tank - Đang xử lý: {base_name}")
        app = CropperApp(root, img, body_path, turret_path)
        root.mainloop()
    except Exception as e:
        import traceback
        traceback.print_exc()
        input("Error. Press Enter to exit.")
