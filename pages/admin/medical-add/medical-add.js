// pages/admin/medical-add/medical-add.js
import { baseUrl } from '../../../utils/api';
const QQMapWX = require('../../../libs/qqmap-wx-jssdk.js')

Page({
  /**
   * 页面的初始数据
   */
  data: {
      formData: {
        name: '',
        price:0.0,
        note:'',
        address:'',
        latitude:0.0,
        longitude:0.0,
        type:1,
      },
      types:[],
      index:0,
      mainImage: '', // 主图临时路径
      mainImageFile: null, // 主图文件对象
      subImages: [], // 副图临时路径数组
      subImageFiles: [], // 副图文件对象数组
      videoPath: '', // 视频临时路径
      videoFile: null // 视频文件对象
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
      const that=this
      const app = getApp();
      // 设置基地ID
     // app.globalData.userInfo={"address":this.addressDetail,"latitude":this.latitude,"longitude":this.longitude}
     console.log("保存的用户信息为：",app.globalData.userInfo)
      this.setData({
        'formData.userId': app.globalData.adminInfo.id,
        'formData.address': app.globalData.userInfo.address,
        'formData.latitude': app.globalData.userInfo.latitude,
        'formData.longitude': app.globalData.userInfo.longitude
      });
     
     wx.request({
                url: baseUrl+'/baseOperations/medMaterial/getType',
                success:function(res){
                  let types=[]
                  for(let i=0;i<res.data.data.length;i++){
                    types.push(res.data.data[i].name)
                  }
                  // console.log(
                  //   res.data.data
                  // )
                  console.log(types);
                  that.setData({
                    types:types
                  })
                }
              })

   },
  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {

  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {

  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },



  bindPickerChange(res){
    console.log(res)
    this.setData({
      'formData.type':Number(res.detail.value)+1,
      index:res.detail.value
    })

  },



  /**
   * 处理输入变化
   */
  handleInput(e) {
    const { field } = e.currentTarget.dataset;
    let { value } = e.detail;

    // 实时输入验证
    switch (field) {
      // case 'name':
      case 'seedsSource':
        // 只允许输入汉字
        value = value.replace(/[^\u4e00-\u9fa5]/g, '');
        break;
      case 'plantArea':
      case 'stock':
        // 只允许输入整数
        value = value.replace(/[^\d]/g, '');
        break;
    }

    this.setData({
      [`formData.${field}`]: value
    });
  },

  /**
   * 处理日期选择
   */
  handleDateChange(e) {
    const { field } = e.currentTarget.dataset;
    const value = e.detail.value;
    this.setData({
      [`formData.${field}`]: value
    });
  },

  /**
   * 处理上传主图
   */
  handleUploadMainImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFile = res.tempFiles[0];
        this.setData({
          mainImage: tempFile.tempFilePath,
          mainImageFile: tempFile
        });
      }
    });
  },

  /**
   * 处理删除主图
   */
  handleDeleteMainImage() {
    this.setData({
      mainImage: '',
      mainImageFile: null
    });
  },

  /**
   * 处理上传副图
   */
  handleUploadSubImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFile = res.tempFiles[0];
        this.setData({
          subImages: [...this.data.subImages, tempFile.tempFilePath],
          subImageFiles: [...this.data.subImageFiles, tempFile]
        });
      }
    });
  },

  /**
   * 处理删除副图
   */
  handleDeleteSubImage(e) {
    const index = e.currentTarget.dataset.index;
    const newSubImages = [...this.data.subImages];
    const newSubImageFiles = [...this.data.subImageFiles];
    newSubImages.splice(index, 1);
    newSubImageFiles.splice(index, 1);
    this.setData({
      subImages: newSubImages,
      subImageFiles: newSubImageFiles
    });
  },

  /**
   * 处理上传视频
   */
  handleUploadVideo() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['video'],
      sourceType: ['album', 'camera'],
      maxDuration: 60,
      camera: 'back',
      success: (res) => {
        const tempFile = res.tempFiles[0];
        // 检查视频大小（限制为100MB）
        if (tempFile.size > 100 * 1024 * 1024) {
          wx.showToast({
            title: '视频大小不能超过100MB',
            icon: 'none'
          });
          return;
        }
        this.setData({
          videoPath: tempFile.tempFilePath,
          videoFile: tempFile
        });
      }
    });
  },

  /**
   * 处理删除视频
   */
  handleDeleteVideo() {
    this.setData({
      videoPath: '',
      videoFile: null
    });
  },

  /**
   * 表单提交
   */
  handleSubmit() {
    const that = this;
    // 验证表单
    if (!this.validateForm()) {
      return;
    }

    // 显示加载提示
    wx.showLoading({
      title: '正在保存...',
      mask: true
    });
    this.setData({
      'formData.sellOrCollect':"sell"
    })
    // 准备FormData
    const formData = {
      'medMaterial': JSON.stringify(this.data.formData),
      'otherFiles': [] // 初始化空数组，用于后续添加其他文件
    };

    // 在控制台输出发送的数据
    console.log('发送给后端的数据：', {
      url: baseUrl+'/baseOperations/medMaterial/add',
      formData: formData,
      mainImage: this.data.mainImage,
      subImages: this.data.subImageFiles,
      video: this.data.videoFile
    });

    // 上传主要数据
    wx.uploadFile({
      url: baseUrl+'/baseOperations/medMaterial/add',
      filePath: this.data.mainImage,
      name: 'primaryFile',
      formData: formData,
      header: {
        'Accept': 'application/json',
        'Content-Type': 'multipart/form-data; boundary=XXX'  // 添加boundary
      },
      success: function(res) {
        // 在控制台输出响应数据
        console.log('后端响应数据：', res.data);
        
        try {
          const result = JSON.parse(res.data);
          if (result.status === 'SUCCESS') {
            const materialId = result.data['新添加的药材id'];
            
            // 创建一个数组来存储所有的上传Promise
            const uploadPromises = [];

            // 添加所有副图的上传Promise
            that.data.subImageFiles.forEach(file => {
              const uploadPromise = new Promise((resolve, reject) => {
                wx.uploadFile({
                  url: baseUrl+'/baseOperations/medMaterial/addOtherImage',
                  filePath: file.tempFilePath,
                  name: 'newFile',
                  formData: {
                    medMaterialId: materialId
                  },
                  header: {
                    'Accept': 'application/json',
                    'Content-Type': 'multipart/form-data; boundary=XXX'
                  },
                  success: res => {
                    try {
                      const data = JSON.parse(res.data);
                      if (data.status === 'SUCCESS') {
                        resolve(data);
                      } else {
                        reject(new Error(data.message || '上传副图失败'));
                      }
                    } catch (error) {
                      reject(error);
                    }
                  },
                  fail: err => reject(err)
                });
              });
              uploadPromises.push(uploadPromise);
            });

            // 如果有视频，添加视频上传Promise
            if (that.data.videoFile) {
              const videoPromise = new Promise((resolve, reject) => {
                wx.uploadFile({
                  url: baseUrl+'/baseOperations/medMaterial/updateVideo',
                  filePath: that.data.videoFile.tempFilePath,
                  name: 'videoFile',
                  formData: {
                    medMaterialId: materialId
                  },
                  header: {
                    'Accept': 'application/json',
                    'Content-Type': 'multipart/form-data; boundary=XXX'
                  },
                  success: res => {
                    try {
                      const data = JSON.parse(res.data);
                      if (data.status === 'SUCCESS') {
                        resolve(data);
                      } else {
                        reject(new Error(data.message || '上传视频失败'));
                      }
                    } catch (error) {
                      reject(error);
                    }
                  },
                  fail: err => reject(err)
                });
              });
              uploadPromises.push(videoPromise);
            }

            // 等待所有上传完成
            Promise.all(uploadPromises)
              .then(() => {
                wx.hideLoading();
                wx.showToast({
                  title: '保存成功',
                  icon: 'success',
                  duration: 2000,
                  success: function() {
                      setTimeout(function() {

                        wx.redirectTo({
                          url: `/pages/admin/medical-detail/medical-detail?id=${materialId}`
                        });
                      }, 2000);
                    }
                });
              })
              .catch(error => {
                wx.hideLoading();
                console.error('上传附件失败:', error);
                wx.showToast({
                  title: error.message || '上传附件失败',
                  icon: 'none',
                  duration: 3000
                });
              });
          } else {
            wx.hideLoading();
            wx.showToast({
              title: result.message || '保存失败',
              icon: 'none',
              duration: 3000
            });
          }
        } catch (error) {
          wx.hideLoading();
          console.error('解析响应数据失败：', error);
          console.log('原始响应数据：', res.data);
          wx.showToast({
            title: '服务器响应格式错误',
            icon: 'error',
            duration: 3000
          });
        }
      },
      fail: function(error) {
        wx.hideLoading();
        console.error('上传失败:', error);
        wx.showToast({
          title: '上传失败',
          icon: 'none',
          duration: 3000
        });
      }
    });
  },

  /**
   * 表单验证
   */
  validateForm() {
    const { formData, mainImage } = this.data;
    
    // 检查必填字段
    if (!formData.name) {
      wx.showToast({ title: '请输入商品名称', icon: 'none' });
      return false;
    }
    // 验证药材名称是否只包含汉字
    // if (!/^[\u4e00-\u9fa5]+$/.test(formData.name)) {
    //   wx.showToast({ title: '药材名称只能包含汉字', icon: 'none' });
    //   return false;
    // }

    // if (!formData.seedsSource) {
    //   wx.showToast({ title: '请输入种子来源', icon: 'none' });
    //   return false;
    // }
    // // 验证种子来源是否只包含汉字
    // if (!/^[\u4e00-\u9fa5]+$/.test(formData.seedsSource)) {
    //   wx.showToast({ title: '种子来源只能包含汉字', icon: 'none' });
    //   return false;
    // }

    // if (!formData.plantTime) {
    //   wx.showToast({ title: '请选择种植时间', icon: 'none' });
    //   return false;
    // }

    // if (!formData.plantArea) {
    //   wx.showToast({ title: '请输入种植面积', icon: 'none' });
    //   return false;
    // }
    // // 验证种植面积是否为正整数
    // if (!/^\d+$/.test(formData.plantArea) || formData.plantArea <= 0) {
    //   wx.showToast({ title: '种植面积必须为正整数', icon: 'none' });
    //   return false;
    // }

    // if (!formData.harvestTime) {
    //   wx.showToast({ title: '请选择收获时间', icon: 'none' });
    //   return false;
    // }

    // if (!formData.storageTime) {
    //   wx.showToast({ title: '请选择入库时间', icon: 'none' });
    //   return false;
    // }

    // if (!formData.stock) {
    //   wx.showToast({ title: '请输入库存量', icon: 'none' });
    //   return false;
    // }
    // // 验证库存量是否为正整数
    // if (!/^\d+$/.test(formData.stock) || formData.stock <= 0) {
    //   wx.showToast({ title: '库存量必须为正整数', icon: 'none' });
    //   return false;
    // }

    // if (!mainImage) {
    //   wx.showToast({ title: '请上传主图', icon: 'none' });
    //   return false;
    // }

    // // 时间前后判断
    // const plantDate = new Date(formData.plantTime);
    // const harvestDate = new Date(formData.harvestTime);
    // const storageDate = new Date(formData.storageTime);

    // // 判断种植时间是否在收获时间之前
    // if (plantDate >= harvestDate) {
    //   wx.showToast({ 
    //     title: '种植时间必须在收获时间之前', 
    //     icon: 'none',
    //     duration: 2000
    //   });
    //   return false;
    // }

    // 判断收获时间是否在入库时间之前
    // if (harvestDate >= storageDate) {
    //   wx.showToast({ 
    //     title: '收获时间必须在入库时间之前', 
    //     icon: 'none',
    //     duration: 2000
    //   });
    //   return false;
    // }

    return true;
  }
});